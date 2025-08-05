type IncidentResponse = {
  success: boolean;
  message: string;
  pagination: Pagination;
  data?: (DataEntity)[] | null;
};
type Pagination = {
  totalArticles: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};
type DataEntity = {
  _id: string;
  title: string;
  url: string;
  summary: Summary;
  date: string;
  source: string;
  keywords?: (string)[] | null;
};
type Summary = {
  title: string;
  summary: string;
  victimCount: number;
  suspectInfo: string;
  politicalAffiliation?: string | null;
  datePublished: string;
  location: string;
  latitude: string;
  longitude: string;
};
