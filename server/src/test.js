const fs = require("node:fs");
const { executablePath } = require("puppeteer");
const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

puppeteer.use(StealthPlugin());

// Enhanced Configuration
const CONFIG = {
  GEMINI_API_KEY: "test api key",
  NEWS_SITES: [
    {
      name: "Prothom Alo",
      url: "https://www.prothomalo.com/topic/হত্যা",
      articleSelector: "a[href*=\"/bangladesh/district/\"]",
      titleSelector: ".tilte-no-link-parent",
      contentSelector: "a",
      waitForSelector: ".title-link",
    },
  ],
  MURDER_KEYWORDS: [
    // English
    "murder",
    "killed",
    "killing",
    "shot dead",
    "stabbed",
    "gunfire",
    "hacked to death",
    "tortured",
    "beaten to death",
    "gunned down",
    "slaughtered",
    "massacre",
    "executed",
    "lynched",
    "assassinated",
    "ambushed",
    "death",
    "fatal attack",
    "victim",
    "found dead",
    "dead body",
    "corpse",
    "body recovered",
    "bloodshed",
    "brutally killed",
    "decapitated",
    "headless body",
    "died from injuries",
    "fatal injuries",
    "shot multiple times",
    "succumbed to injuries",
    "violent death",

    // Bengali
    "খুন",
    "হত্যা",
    "হত্যাকাণ্ড",
    "গলা কাটা",
    "ছুরিকাঘাত",
    "গুলি",
    "গুলি করে হত্যা",
    "মেরে ফেলা",
    "প্রাণনাশ",
    "পিটিয়ে হত্যা",
    "নিহত",
    "মৃত",
    "হত্যার শিকার",
    "লাশ",
    "মৃতদেহ",
    "গলাকাটা লাশ",
    "রক্তাক্ত",
    "নৃশংস হত্যা",
    "হত্যার ঘটনা",
    "পুলিশ লাশ উদ্ধার",
    "গুলিবিদ্ধ",
    "মৃত্যু",
    "অস্ত্রধারীর হামলা",
    "আক্রমণে নিহত",
    "পিটিয়ে মারার ঘটনা",
    "হত্যার অভিযোগ",
    "হত্যার রহস্য",
    "হত্যাকারী",
    "মৃত্যু হয়েছে",
    "হত্যা করা হয়েছে",
    "লাশ উদ্ধার",
    "গলায় দড়ি",
    "আত্মহত্যা নয় হত্যা",
  ],
  OUTPUT_FILE: "murder_news.json",
  MAX_ARTICLES: 20,
  SCROLL_DEPTH: 3,
  BROWSER_SETTINGS: {
    headless: true,
    executablePath: executablePath(),
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--single-process",
    ],
    timeout: 30000,
  },
};

async function runScraper() {
  console.log("🚀 Starting news scraper...");
  const browser = await puppeteer.launch(CONFIG.BROWSER_SETTINGS);

  try {
    if (!fs.existsSync(CONFIG.OUTPUT_FILE)) {
      fs.writeFileSync(CONFIG.OUTPUT_FILE, "[]");
    }

    for (const site of CONFIG.NEWS_SITES) {
      await scrapeNewsSite(browser, site);
    }
  }
  catch (error) {
    console.error("❌ Main scraper error:", error.message);
  }
  finally {
    await browser.close();
    console.log("Browser closed.");
  }
}

async function scrapeNewsSite(browser, siteConfig) {
  const page = await browser.newPage();
  try {
    console.log(`\n🌐 Scraping ${siteConfig.name}...`);
    await page.setViewport({ width: 1366, height: 768 });
    await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36");

    console.log(`Navigating to ${siteConfig.url}...`);
    await page.goto(siteConfig.url, {
      waitUntil: "networkidle2",
      timeout: 60000,
    });

    console.log("Scrolling to load more articles...");
    await autoScroll(page);

    console.log("Finding articles...");
    const articles = await extractArticleLinks(page, siteConfig);
    console.log(`Found ${articles.length} articles`);

    for (const article of articles) {
      const alreadySaved = fs.existsSync(CONFIG.OUTPUT_FILE)
        && JSON.parse(fs.readFileSync(CONFIG.OUTPUT_FILE)).some(item => item.url === article.url);

      if (alreadySaved)
        continue;

      await processArticleWithRetry(browser, article, siteConfig);
    }
  }
  catch (error) {
    console.error(`Error scraping ${siteConfig.name}:`, error.message);
  }
  finally {
    await safePageClose(page);
  }
}

async function processArticleWithRetry(browser, article, siteConfig, retries = 2) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await processArticle(browser, article, siteConfig);
    }
    catch (error) {
      console.error(`Attempt ${attempt} failed for ${article.url}:`, error.message);
      if (attempt === retries)
        throw error;
      await delay(2000);
    }
  }
}

async function processArticle(browser, article, siteConfig) {
  const page = await browser.newPage();
  let content;

  try {
    console.log(`\n📰 Processing: ${article.title.substring(0, 50)}...`);
    console.log(`🔗 URL: ${article.url}`);

    await page.goto(article.url, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await page.waitForSelector(siteConfig.contentSelector, { timeout: 30000 });

    content = await page.evaluate((config) => {
      const getText = (selector) => {
        const el = document.querySelector(selector);
        return el ? el.textContent.trim() : "";
      };

      return {
        title: getText(config.titleSelector) || getText("h1"),
        body: getText(config.contentSelector)
          || Array.from(document.querySelectorAll("p"))
            .map(p => p.textContent.trim())
            .filter(t => t.length > 0)
            .join("\n"),
        date: getText("time") || new Date().toLocaleDateString(),
      };
    }, siteConfig);
  }
  catch (err) {
    console.error("Failed to extract content:", err.message);
    return false;
  }
  finally {
    await safePageClose(page); // ✅ Ensure the page is fully closed before API call
  }

  if (isMurderRelated(`${content.title} ${content.body}`)) {
    console.log("🔪 Murder-related content detected!");

    // ✅ Now call Gemini API safely (after Puppeteer page is fully closed)
    const summary = await summarizeContent(content.body);

    if (!summary) {
      console.error("❌ Failed to get summary");
      return false;
    }

    const newsItem = {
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

  console.log("⏩ Not murder-related, skipping...");
  return false;
}

// Utility Functions

async function autoScroll(page) {
  for (let i = 0; i < CONFIG.SCROLL_DEPTH; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await delay(2000);
  }
}

function extractArticleLinks(page, siteConfig) {
  return page.evaluate((config) => {
    const articles = [];
    document.querySelectorAll(config.articleSelector).forEach((article) => {
      const titleEl = article.querySelector(config.titleSelector) || article;
      if (article.href) {
        articles.push({
          title: titleEl.textContent.trim(),
          url: article.href,
        });
      }
    });
    return articles;
  }, siteConfig);
}

async function summarizeContent(rawText) {
  const prompt = createPrompt(rawText);

  const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  const response = await fetch(`${GEMINI_API_URL}?key=${CONFIG.GEMINI_API_KEY}`, {
    method: "POST",
    signal: controller.signal,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }],
      }],
    }),
  });

  clearTimeout(timeoutId);

  if (!response.ok) {
    console.error("Gemini API error:", response.statusText);
    return null;
  }

  const data = await response.json();
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!responseText) {
    console.error("Missing response text");
    return null;
  }

  try {
    const json = JSON.parse(
      responseText.replace(/```json/g, "").replace(/```/g, "").trim(),
    );
    return json;
  }
  catch {
    clearTimeout(timeoutId);
    console.error("Failed to parse Gemini response:", responseText);
    return null;
  }
}

function createPrompt(newsText) {
  return `
You are a political news intelligence agent.

Your task is to read a raw news article (in Bengali or English) and extract the **structured key facts**.

⚠️ Strict rules:
- You must ONLY return a valid JSON object. No extra text.
- If any field is missing, leave it empty or null (but still include it).
- Output must be JSON.parse() compatible.
- Do not return markdown blocks.

📄 Input News:
"""
${newsText}
"""

🧾 Output JSON Format:

{
  "title": string,
  "summary": string,
  "victimCount": number,
  "suspectInfo": string,
  "politicalAffiliation": string, // Name of any political party involved or null
  "datePublished": string, // in YYYY-MM-DD format
  "location": string // e.g., "Dhaka, Bangladesh"
}
`;
}

function isMurderRelated(text) {
  return CONFIG.MURDER_KEYWORDS.some(keyword =>
    text.toLowerCase().includes(keyword.toLowerCase()),
  );
}

function findMurderKeywords(text) {
  return CONFIG.MURDER_KEYWORDS.filter(keyword =>
    text.toLowerCase().includes(keyword.toLowerCase()),
  );
}

function saveMurderNews(newsItem) {
  try {
    let currentData = [];
    if (fs.existsSync(CONFIG.OUTPUT_FILE)) {
      currentData = JSON.parse(fs.readFileSync(CONFIG.OUTPUT_FILE));
    }

    if (!currentData.some(item => item.url === newsItem.url)) {
      currentData.push(newsItem);
      fs.writeFileSync(CONFIG.OUTPUT_FILE, JSON.stringify(currentData, null, 2));
      console.log("💾 Saved:");
    }
    else {
      console.log("🔁 Duplicate article. Not saved again.");
    }
  }
  catch (error) {
    console.error("Error saving news:", error);
  }
}

async function safePageClose(page) {
  try {
    if (page && !page.isClosed()) {
      await page.close();
    }
  }
  catch (error) {
    console.error("Error closing page:", error.message);
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

runScraper().catch(console.error);
