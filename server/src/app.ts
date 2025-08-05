import type { Application, NextFunction, Request, Response } from "express";
import type { Filter, SortDirection } from "mongodb";

import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import morgan from "morgan";

import type { NewsItem } from "@/types";

import { CONFIG } from "@/config";
import { getCollection } from "@/db";

export const app: Application = express();

const origin = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://ummah-connect-client.vercel.app",
];

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_, __, ___, options) => {
    throw new Error(`Too many requests. Limit is ${options.max} per ${options.windowMs / 60000} minutes.`);
  },
});

app.use(express.json());
app.use(morgan("dev"));
app.use(cors({ origin, credentials: true }));
app.use(limiter);

app.get("/api/v1/news", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const collection = await getCollection<NewsItem>(CONFIG.MONGO_COLLECTION_NAME);
    const page = Number.parseInt(req.query.page as string) || 1;
    const limit = Number.parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const query: Filter<NewsItem> = {};

    const search = req.query.search as string;
    const location = req.query.location as string;
    const party = req.query.party as string;
    const victimCountMin = Number.parseInt(req.query.victimCountMin as string);
    const victimCountMax = Number.parseInt(req.query.victimCountMax as string);
    const date = req.query.date as string;

    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { title: regex },
        { "summary.summary": regex },
      ];
    }

    if (location) {
      query["summary.location"] = new RegExp(location, "i");
    }
    if (party) {
      query["summary.politicalAffiliation"] = new RegExp(party, "i");
    }

    if (!Number.isNaN(victimCountMin) || !Number.isNaN(victimCountMax)) {
      query["summary.victimCount"] = {};
      if (!Number.isNaN(victimCountMin))
        query["summary.victimCount"].$gte = victimCountMin;
      if (!Number.isNaN(victimCountMax))
        query["summary.victimCount"].$lte = victimCountMax;
    }

    if (date && ["1", "7", "15", "30"].includes(date)) {
      const daysAgo = Number.parseInt(date, 10);
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - daysAgo);
      query["summary.datePublished"] = { $gte: fromDate.toISOString() };
    }

    let sort: { [key: string]: SortDirection } = { date: -1 };
    const sortParam = req.query.sort as string;

    if (sortParam) {
      const [field, order] = sortParam.split("_");
      const sortOrder: SortDirection = order === "asc" ? 1 : -1;
      if (field === "date" || field === "title" || field === "victimCount") {
        sort = {
          [field === "victimCount" ? "summary.victimCount" : field]: sortOrder,
        };
      }
    }

    const totalArticles = await collection.countDocuments(query);
    const totalPages = Math.ceil(totalArticles / limit);
    const articles = await collection.find(query).sort(sort).skip(skip).limit(limit).toArray();

    res.status(200).json({
      success: true,
      message: "News fetched successfully",
      pagination: {
        totalArticles,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      data: articles,
    });
  }
  catch (error) {
    next(error);
  }
});

app.get("/api/v1/news/affiliations", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const collection = await getCollection<NewsItem>(CONFIG.MONGO_COLLECTION_NAME);

    const affiliations = await collection
      .aggregate([
        {
          $match: {
            "summary.politicalAffiliation": {
              $exists: true,
              $ne: null,
              $nin: ["", "null"],
            },
          },
        },
        {
          $group: {
            _id: "$summary.politicalAffiliation",
          },
        },
        {
          $project: {
            _id: 0,
            politicalAffiliation: "$_id",
          },
        },
        {
          $sort: {
            politicalAffiliation: 1,
          },
        },
      ])
      .toArray();

    const uniqueAffiliations = Array.from(
      new Set(
        affiliations
          .map(item => item.politicalAffiliation?.normalize("NFC")?.trim())
          .filter(Boolean),
      ),
    );

    res.status(200).json({
      success: true,
      message: "Unique political affiliations fetched",
      data: uniqueAffiliations,
    });
  }
  catch (error) {
    next(error);
  }
});

app.get("/", (_, res) => res.send("Server is running..."));

app.use((err: any, _: Request, res: Response) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Something went wrong",
  });
});
