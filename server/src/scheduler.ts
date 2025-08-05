import cron from "node-cron";

import { runScraper } from "@/bot";

console.log("✅ Cron job scheduler started.");
console.log("🕒 The scraper will run at the beginning of every hour.");

// একটি ফ্ল্যাগ যা ট্র্যাক করবে স্ক্র্যাপারটি বর্তমানে চলছে কিনা।
// এটি একাধিকবার একই সাথে চলা থেকে বিরত রাখবে।
let isScrapingRunning = false;

/**
 * প্রতি ঘন্টার শুরুতে এই ক্রন জবটি চলবে।
 * Cron Pattern: '0 * * * *'
 * ┬ ┬ ┬ ┬ ┬
 * │ │ │ │ │
 * │ │ │ │ └───── দিনের নাম (0 - 6) (রবিবার থেকে শনিবার)
 * │ │ │ └────────── মাস (1 - 12)
 * │ │ └─────────────── মাসের দিন (1 - 31)
 * │ └──────────────────── ঘন্টা (0 - 23)
 * └───────────────────────── মিনিট (0 - 59)
 *
 * '0 * * * *' মানে প্রতি ঘন্টার '0' মিনিটে টাস্কটি রান হবে।
 */
cron.schedule("0 * * * *", async () => {
  console.log(`\n⏰ Cron job triggered at: ${new Date().toLocaleString()}`);

  if (isScrapingRunning) {
    console.log("⚠️ Scraper is already running. Skipping this schedule to prevent overlap.");
    return;
  }

  try {
    isScrapingRunning = true;
    console.log("🚀 Starting the hourly scrape...");

    await runScraper();

    console.log("✅ Hourly scrape finished successfully.");
  }
  catch (error: any) {
    console.error("❌ An error occurred during the scheduled scrape:", error.message);
  }
  finally {
    isScrapingRunning = false;
  }
});
// (async () => {
//   await runScraper();
// })();
