export type AssetClass = "Stock" | "ETF" | "Crypto" | "Index" | "Commodity" | "Currency";
export type DataMode = "live" | "partial" | "demo";
export type DataSource = "live" | "demo";

export const PRICE_RANGES = ["1mo", "3mo", "6mo", "1y", "5y"] as const;
export type PriceRange = (typeof PRICE_RANGES)[number];

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  currency: string;
  exchange: string;
  assetClass: AssetClass;
  marketState: string;
  asOf: string;
  source: DataSource;
  volume: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  spark: number[];
}

export interface PricePoint {
  timestamp: number;
  close: number;
}

export interface FundamentalPoint {
  date: string;
  revenue: number | null;
  netIncome: number | null;
  freeCashFlow: number | null;
}

export interface Fundamentals {
  marketCap: number | null;
  peRatio: number | null;
  priceToBook: number | null;
  priceToSales: number | null;
  evToEbitda: number | null;
  revenueGrowth: number | null;
  profitMargin: number | null;
  returnOnEquity: number | null;
  debtToEquity: number | null;
  freeCashFlow: number | null;
  totalRevenue: number | null;
  netIncome: number | null;
  sharesOutstanding: number | null;
  eps: number | null;
  dividendYield: number | null;
  beta: number | null;
  cash: number | null;
  totalDebt: number | null;
  annual: FundamentalPoint[];
  source: string;
  asOf: string | null;
}

export interface AssetDetails {
  quote: Quote;
  history: PricePoint[];
  fundamentals: Fundamentals;
  range: PriceRange;
}

export interface SearchResult {
  symbol: string;
  name: string;
  exchange: string;
  assetClass: AssetClass;
  source: DataSource;
}

export interface MarketError {
  symbol: string;
  message: string;
}

export interface MarketResponse {
  quotes: Quote[];
  errors: MarketError[];
  mode: DataMode;
  asOf: string;
}

export interface SearchResponse {
  results: SearchResult[];
  mode: DataMode;
}

export interface Holding {
  id: string;
  symbol: string;
  shares: number;
  averageCost: number;
}

export type TerminalView = "overview" | "markets" | "valuation" | "portfolio";
