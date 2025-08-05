import type { Collection, Db } from "mongodb";

import { MongoClient } from "mongodb";

import { CONFIG } from "@/config";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/mydb";

let client: MongoClient;
let db: Db;

export async function connectToDB(): Promise<Db> {
  if (db)
    return db;

  if (!client) {
    client = new MongoClient(uri);
    await client.connect();
  }

  db = client.db(CONFIG.MONGO_DB_NAME);
  return db;
}

export async function getCollection<T extends import("mongodb").Document = import("mongodb").Document>(name: string): Promise<Collection<T>> {
  const db = await connectToDB();
  return db.collection<T>(name);
}

export async function disconnectDB() {
  if (client)
    await client.close();
  db = undefined as any;
  client = undefined as any;
}
