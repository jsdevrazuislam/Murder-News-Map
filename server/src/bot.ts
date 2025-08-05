import type { Browser, Page } from "puppeteer";

import puppeteer from "puppeteer-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";

import type { ArticleContent, ArticleLink, NewsItem, SiteConfig, SummaryJson } from "@/types";

import { CONFIG } from "@/config";
import { getCollection } from "@/db";

puppeteer.use(StealthPlugin());

export async function runScraper(): Promise<void> {
  console.log("🚀 Starting news scraper...");
  const browser: Browser = await puppeteer.launch(CONFIG.BROWSER_SETTINGS);

  try {
    for (const site of CONFIG.NEWS_SITES) {
      await scrapeNewsSite(browser, site);
    }
  }
  catch (error: any) {
    console.error("❌ Main scraper error:", error.message);
  }
  finally {
    await browser.close();
    console.log("Browser closed.");
  }
}

async function scrapeNewsSite(browser: Browser, siteConfig: SiteConfig): Promise<void> {
  const totalPagesToScrape = 3;

  for (let i = 1; i <= totalPagesToScrape; i++) {
    const page: Page = await browser.newPage();
    try {
      const paginatedUrl = i === 1 ? siteConfig.url : `${siteConfig.url}?page=${i}`;

      console.log(`\n🌐 Scraping Page ${i} of ${siteConfig.name}...`);
      await page.setViewport({ width: 1366, height: 768 });
      await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36");

      console.log(`Navigating to ${paginatedUrl}...`);
      await page.goto(paginatedUrl, {
        waitUntil: "networkidle2",
        timeout: 60000,
      });

      console.log("Scrolling to load more articles (if any)...");
      await autoScroll(page);

      console.log("Finding articles on this page...");
      const articles: ArticleLink[] = await extractArticleLinks(page, siteConfig);
      console.log(`Found ${articles.length} articles on page ${i}`);

      for (const article of articles) {
        await processArticleWithRetry(browser, article, siteConfig);
      }
    }
    catch (error: any) {
      console.error(`Error scraping page ${i} of ${siteConfig.name}:`, error.message);
    }
    finally {
      await safePageClose(page);
    }
  }
}

async function processArticleWithRetry(browser: Browser, article: ArticleLink, siteConfig: SiteConfig, retries: number = 2): Promise<boolean | void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await processArticle(browser, article, siteConfig);
    }
    catch (error: any) {
      console.error(`Attempt ${attempt} failed for ${article.url}:`, error.message);
      if (attempt === retries)
        throw error;
      await delay(2000);
    }
  }
}

async function processArticle(browser: Browser, article: ArticleLink, siteConfig: SiteConfig): Promise<boolean> {
  const page: Page = await browser.newPage();
  let content: ArticleContent | null = null;

  try {
    console.log(`\n📰 Processing: ${article.title.substring(0, 50)}...`);
    console.log(`🔗 URL: ${article.url}`);

    await page.goto(article.url, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await page.waitForSelector(siteConfig.contentSelector, { timeout: 30000 });

    content = await page.evaluate((config: SiteConfig): ArticleContent => {
      const getText = (selector: string): string => {
        const el = document.querySelector(selector);
        return el ? (el as HTMLElement).textContent?.trim() ?? "" : "";
      };

      const bodyText = getText(config.contentSelector)
        || Array.from(document.querySelectorAll("p"))
          .map(p => p.textContent?.trim() ?? "")
          .filter(t => t.length > 0)
          .join("\n");

      return {
        title: getText(config.titleSelector) || getText("h1"),
        body: bodyText,
        date: getText("time") || new Date().toLocaleDateString(),
      };
    }, siteConfig);
  }
  catch (err: any) {
    console.error("Failed to extract content:", err.message);
    return false;
  }
  finally {
    await safePageClose(page);
  }

  if (content && isMurderRelated(`${content.title} ${content.body}`)) {
    console.log("🔪 Murder-related content detected!");

    const collection = await getCollection<NewsItem>(CONFIG.MONGO_COLLECTION_NAME);

    const existingArticle = await collection.findOne({ url: article.url });

    if (!existingArticle) {
      const summary = await summarizeContent(content.body, content.date);

      if (!summary) {
        console.error("❌ Failed to get summary");
        return false;
      }

      const newsItem: NewsItem = {
        title: content.title,
        url: article.url,
        summary,
        date: content.date,
        source: siteConfig.name,
        keywords: findMurderKeywords(`${content.title} ${content.body}`),
      };

      saveMurderNews(newsItem);
      return true;
    }
    else {
      console.log("🔁 Duplicate article in MongoDB. Not saved again:");
      return false;
    }
  }

  console.log("⏩ Not murder-related, skipping...");
  return false;
}

async function autoScroll(page: Page): Promise<void> {
  for (let i = 0; i < CONFIG.SCROLL_DEPTH; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await delay(2000);
  }
}

function extractArticleLinks(page: Page, siteConfig: SiteConfig): Promise<ArticleLink[]> {
  return page.evaluate((config: SiteConfig): ArticleLink[] => {
    const articles: ArticleLink[] = [];
    document.querySelectorAll<HTMLAnchorElement>(config.articleSelector).forEach((articleEl) => {
      const titleEl = articleEl.querySelector(config.titleSelector) || articleEl;
      if (articleEl.href) {
        articles.push({
          title: (titleEl as HTMLElement).textContent?.trim() ?? "",
          url: articleEl.href,
        });
      }
    });
    return articles;
  }, siteConfig);
}

async function summarizeContent(rawText: string, date: string): Promise<SummaryJson | null> {
  const prompt = createPrompt(rawText, date);

  const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${CONFIG.GEMINI_API_KEY}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("Gemini API error:", response.status, response.statusText);
      return null;
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      console.error("Missing response text from Gemini API");
      return null;
    }

    const cleanedText = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
    const json: SummaryJson = JSON.parse(cleanedText);
    return json;
  }
  catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      console.error("Gemini API request timed out.");
    }
    else {
      console.error("Failed to parse or fetch Gemini response:", err.message);
    }
    return null;
  }
}

function createPrompt(newsText: string, date: string): string {
  return `
You are a political news intelligence agent.

Your task is to read a raw news article (in Bengali) and extract the **structured key facts**.

⚠️ Strict rules:
- You must ONLY return a valid JSON object. No extra text.
- If any field is missing, leave it empty or null (but still include it).
- Output must be JSON.parse() compatible.
- Do not return markdown blocks.

📄 Input News:
"""
${newsText}
datePublished: "${date}" use this date for datePublished field
"""

🧾 Output JSON Format:

{
  "title": string,
  "summary": string,
  "victimCount": number,
  "suspectInfo": string,
  "politicalAffiliation": string | null, // e.g., "আওয়ামী লীগ", "ছাত্রলীগ", "স্বেচ্ছাসেবক দল", "এনসিপি, "ছাত্র শিবির", "জাতীয় পার্টি", "জামায়াতে ইসলামী" etc.
  "datePublished": string, // mongoDb date form format so user can filter by date
  "location": string // e.g., "Dhaka, Bangladesh"
  "latitude": string // e.g., "Based On Location Name Need latitude"
  "longitude": string // e.g., "Based On Location Name Need longitude"
}
`;
}

function isMurderRelated(text: string): boolean {
  const lowercasedText = text.toLowerCase();
  return CONFIG.MURDER_KEYWORDS.some(keyword =>
    lowercasedText.includes(keyword.toLowerCase()),
  );
}

function findMurderKeywords(text: string): string[] {
  const lowercasedText = text.toLowerCase();
  return CONFIG.MURDER_KEYWORDS.filter(keyword =>
    lowercasedText.includes(keyword.toLowerCase()),
  );
}

async function saveMurderNews(newsItem: NewsItem): Promise<void> {
  try {
    const collection = await getCollection<NewsItem>(CONFIG.MONGO_COLLECTION_NAME);
    await collection.insertOne(newsItem);
    console.log("💾 Saved to MongoDB:", newsItem.title);
  }
  catch (error: any) {
    console.error("Error saving news to MongoDB:", error.message);
  }
}

async function safePageClose(page: Page): Promise<void> {
  try {
    if (page && !page.isClosed()) {
      await page.close();
    }
  }
  catch (error: any) {
    console.error("Error closing page:", error.message);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
