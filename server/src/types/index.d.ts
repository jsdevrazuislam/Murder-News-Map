export type SiteConfig = {
  name: string;
  url: string;
  articleSelector: string;
  titleSelector: string;
  contentSelector: string;
  waitForSelector: string;
};

export type AppConfig = {
  GEMINI_API_KEY: string;
  NEWS_SITES: SiteConfig[];
  MURDER_KEYWORDS: string[];
  MAX_ARTICLES: number;
  SCROLL_DEPTH: number;
  BROWSER_SETTINGS: {
    headless: boolean;
    executablePath: string;
    args: string[];
    timeout: number;
  };
  MONGO_URI: string;
  MONGO_DB_NAME: string;
  MONGO_COLLECTION_NAME: string;
  PORT: number;
};

export type ArticleLink = {
  title: string;
  url: string;
};

export type ArticleContent = {
  title: string;
  body: string;
  date: string;
};

export type SummaryJson = {
  title: string;
  summary: string;
  victimCount: number;
  suspectInfo: string;
  politicalAffiliation: string | null;
  datePublished: string;
  location: string;
};

export type NewsItem = {
  title: string;
  url: string;
  summary: SummaryJson;
  date: string;
  source: string;
  keywords: string[];
};
