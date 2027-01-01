import type {
  AssetClass,
  AssetDetails,
  Fundamentals,
  PricePoint,
  PriceRange,
  Quote,
  SearchResult,
} from "@/lib/types";

export const DEMO_AS_OF = "2025-06-30T20:00:00.000Z";
export const DEFAULT_WATCHLIST = ["AAPL", "MSFT", "NVDA", "AMZN", "SPY", "QQQ", "BTC-USD", "GLD"];
export const MARKET_SYMBOLS = ["^GSPC", "^IXIC", "^DJI", "^RUT", "^VIX", "BTC-USD"];

interface DemoSeed {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  assetClass: AssetClass;
  exchange: string;
  currency: string;
}

const seeds: DemoSeed[] = [
  { symbol: "AAPL", name: "Apple Inc.", price: 205.17, changePercent: 0.84, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "MSFT", name: "Microsoft Corporation", price: 497.41, changePercent: 1.12, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "NVDA", name: "NVIDIA Corporation", price: 157.75, changePercent: 2.41, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "AMZN", name: "Amazon.com, Inc.", price: 219.39, changePercent: -0.36, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "GOOGL", name: "Alphabet Inc.", price: 176.23, changePercent: 0.51, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "META", name: "Meta Platforms, Inc.", price: 738.09, changePercent: 1.67, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "TSLA", name: "Tesla, Inc.", price: 317.66, changePercent: -2.18, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "AVGO", name: "Broadcom Inc.", price: 275.50, changePercent: 1.94, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc.", price: 141.90, changePercent: 0.72, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "NFLX", name: "Netflix, Inc.", price: 1339.00, changePercent: -0.44, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "JPM", name: "JPMorgan Chase & Co.", price: 289.91, changePercent: 0.38, assetClass: "Stock", exchange: "NYSE", currency: "USD" },
  { symbol: "V", name: "Visa Inc.", price: 355.50, changePercent: 0.29, assetClass: "Stock", exchange: "NYSE", currency: "USD" },
  { symbol: "XOM", name: "Exxon Mobil Corporation", price: 107.80, changePercent: -0.71, assetClass: "Stock", exchange: "NYSE", currency: "USD" },
  { symbol: "UNH", name: "UnitedHealth Group Incorporated", price: 312.00, changePercent: -1.26, assetClass: "Stock", exchange: "NYSE", currency: "USD" },
  { symbol: "COIN", name: "Coinbase Global, Inc.", price: 350.00, changePercent: 4.12, assetClass: "Stock", exchange: "Nasdaq", currency: "USD" },
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", price: 617.74, changePercent: 0.46, assetClass: "ETF", exchange: "NYSE Arca", currency: "USD" },
  { symbol: "QQQ", name: "Invesco QQQ Trust", price: 539.80, changePercent: 0.81, assetClass: "ETF", exchange: "Nasdaq", currency: "USD" },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", price: 566.20, changePercent: 0.45, assetClass: "ETF", exchange: "NYSE Arca", currency: "USD" },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", price: 216.40, changePercent: 0.18, assetClass: "ETF", exchange: "NYSE Arca", currency: "USD" },
  { symbol: "GLD", name: "SPDR Gold Shares", price: 302.50, changePercent: 0.62, assetClass: "ETF", exchange: "NYSE Arca", currency: "USD" },
  { symbol: "TLT", name: "iShares 20+ Year Treasury Bond ETF", price: 86.20, changePercent: -0.24, assetClass: "ETF", exchange: "Nasdaq", currency: "USD" },
  { symbol: "BTC-USD", name: "Bitcoin USD", price: 107180, changePercent: 2.34, assetClass: "Crypto", exchange: "CCC", currency: "USD" },
  { symbol: "ETH-USD", name: "Ethereum USD", price: 2470.32, changePercent: 3.18, assetClass: "Crypto", exchange: "CCC", currency: "USD" },
  { symbol: "SOL-USD", name: "Solana USD", price: 158.42, changePercent: -1.44, assetClass: "Crypto", exchange: "CCC", currency: "USD" },
  { symbol: "^GSPC", name: "S&P 500", price: 6204.95, changePercent: 0.52, assetClass: "Index", exchange: "SNP", currency: "USD" },
  { symbol: "^IXIC", name: "NASDAQ Composite", price: 20369.73, changePercent: 0.74, assetClass: "Index", exchange: "Nasdaq", currency: "USD" },
  { symbol: "^DJI", name: "Dow Jones Industrial Average", price: 44094.77, changePercent: 0.31, assetClass: "Index", exchange: "DJT", currency: "USD" },
  { symbol: "^RUT", name: "Russell 2000", price: 2170.00, changePercent: 0.21, assetClass: "Index", exchange: "RUT", currency: "USD" },
  { symbol: "^VIX", name: "CBOE Volatility Index", price: 16.73, changePercent: -4.22, assetClass: "Index", exchange: "CBOE", currency: "USD" },
  { symbol: "GC=F", name: "Gold Futures", price: 3310.40, changePercent: 0.58, assetClass: "Commodity", exchange: "CMX", currency: "USD" },
  { symbol: "CL=F", name: "Crude Oil Futures", price: 65.11, changePercent: -0.93, assetClass: "Commodity", exchange: "NYM", currency: "USD" },
  { symbol: "EURUSD=X", name: "EUR/USD", price: 1.1786, changePercent: 0.16, assetClass: "Currency", exchange: "CCY", currency: "USD" },
];

const genericSeeds = new Map<string, DemoSeed>();
const historyCache = new Map<string, PricePoint[]>();

function hashSeed(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomGenerator(seed: string) {
  let state = hashSeed(seed);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function inferAssetClass(symbol: string, instrumentType = ""): AssetClass {
  const normalized = symbol.toUpperCase();
  const type = instrumentType.toUpperCase();
  if (type.includes("ETF")) return "ETF";
  if (type.includes("INDEX") || normalized.startsWith("^")) return "Index";
  if (type.includes("CRYPTO") || /-(USD|USDT|EUR|BTC)$/.test(normalized)) return "Crypto";
  if (type.includes("CURRENCY") || normalized.endsWith("=X")) return "Currency";
  if (type.includes("FUTURE") || normalized.endsWith("=F")) return "Commodity";
  return "Stock";
}

function getSeed(symbol: string) {
  const normalized = symbol.toUpperCase();
  const existing = seeds.find((seed) => seed.symbol === normalized);
  if (existing) return existing;
  if (genericSeeds.has(normalized)) return genericSeeds.get(normalized)!;
  const random = randomGenerator(normalized);
  const generated: DemoSeed = {
    symbol: normalized,
    name: `${normalized} demo asset`,
    price: Number((25 + random() * 475).toFixed(2)),
    changePercent: Number((random() * 6 - 3).toFixed(2)),
    assetClass: inferAssetClass(normalized),
    exchange: "DEMO",
    currency: "USD",
  };
  genericSeeds.set(normalized, generated);
  return generated;
}

function tradingTimestamps(count: number) {
  const timestamps: number[] = [];
  const cursor = new Date(DEMO_AS_OF);
  while (timestamps.length < count) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) timestamps.unshift(cursor.getTime());
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return timestamps;
}

function generateHistory(seed: DemoSeed) {
  const cached = historyCache.get(seed.symbol);
  if (cached) return cached;
  const random = randomGenerator(`${seed.symbol}-history`);
  const count = 1300;
  const raw = [1];
  const dailyVolatility = seed.assetClass === "Crypto" ? 0.032 : seed.assetClass === "Index" ? 0.008 : 0.014;
  const drift = seed.assetClass === "Crypto" ? 0.00075 : seed.assetClass === "Index" ? 0.00022 : 0.00032;

  for (let index = 1; index < count; index += 1) {
    const cycle = Math.sin(index / 37) * dailyVolatility * 0.24;
    const shock = (random() - 0.5) * dailyVolatility;
    raw.push(raw[index - 1] * Math.max(0.2, 1 + drift + cycle + shock));
  }

  const scale = seed.price / raw[raw.length - 1];
  const closes = raw.map((value) => value * scale);
  closes[closes.length - 2] = seed.price / (1 + seed.changePercent / 100);
  closes[closes.length - 1] = seed.price;
  const timestamps = tradingTimestamps(count);
  const history = timestamps.map((timestamp, index) => ({ timestamp, close: closes[index] }));
  historyCache.set(seed.symbol, history);
  return history;
}

export function emptyFundamentals(source = "Fundamentals unavailable"): Fundamentals {
  return {
    marketCap: null,
    peRatio: null,
    priceToBook: null,
    priceToSales: null,
    evToEbitda: null,
    revenueGrowth: null,
    profitMargin: null,
    returnOnEquity: null,
    debtToEquity: null,
    freeCashFlow: null,
    totalRevenue: null,
    netIncome: null,
    sharesOutstanding: null,
    eps: null,
    dividendYield: null,
    beta: null,
    cash: null,
    totalDebt: null,
    annual: [],
    source,
    asOf: null,
  };
}

interface FundamentalSeed {
  revenue: number;
  netIncome: number;
  freeCashFlow: number;
  shares: number;
  eps: number;
  growth: number;
  roe: number;
  debtToEquity: number;
  cash: number;
  debt: number;
}

const fundamentalOverrides: Record<string, FundamentalSeed> = {
  AAPL: { revenue: 391.0e9, netIncome: 93.7e9, freeCashFlow: 108.8e9, shares: 15.2e9, eps: 6.08, growth: 5.2, roe: 160, debtToEquity: 150, cash: 65e9, debt: 98e9 },
  MSFT: { revenue: 245.1e9, netIncome: 88.1e9, freeCashFlow: 74.1e9, shares: 7.43e9, eps: 11.80, growth: 14.0, roe: 36, debtToEquity: 32, cash: 75e9, debt: 42e9 },
  NVDA: { revenue: 130.5e9, netIncome: 72.9e9, freeCashFlow: 60.9e9, shares: 24.4e9, eps: 2.94, growth: 114, roe: 115, debtToEquity: 18, cash: 38e9, debt: 8.5e9 },
  AMZN: { revenue: 638.0e9, netIncome: 59.2e9, freeCashFlow: 47.7e9, shares: 10.6e9, eps: 5.53, growth: 11.0, roe: 24, debtToEquity: 42, cash: 78e9, debt: 52e9 },
  GOOGL: { revenue: 350.0e9, netIncome: 100.1e9, freeCashFlow: 72.8e9, shares: 12.3e9, eps: 8.04, growth: 13.9, roe: 32, debtToEquity: 12, cash: 95e9, debt: 28e9 },
  META: { revenue: 164.5e9, netIncome: 62.4e9, freeCashFlow: 52.1e9, shares: 2.53e9, eps: 23.86, growth: 21.9, roe: 38, debtToEquity: 28, cash: 72e9, debt: 29e9 },
  TSLA: { revenue: 97.7e9, netIncome: 7.1e9, freeCashFlow: 3.7e9, shares: 3.21e9, eps: 2.04, growth: 1.0, roe: 10, debtToEquity: 18, cash: 36e9, debt: 8e9 },
  JPM: { revenue: 177.6e9, netIncome: 58.5e9, freeCashFlow: 42.0e9, shares: 2.84e9, eps: 19.75, growth: 8.0, roe: 18, debtToEquity: 210, cash: 120e9, debt: 420e9 },
};

function getFundamentalSeed(symbol: string, price: number): FundamentalSeed {
  const override = fundamentalOverrides[symbol];
  if (override) return override;
  const random = randomGenerator(`${symbol}-fundamentals`);
  const shares = (0.5 + random() * 5) * 1e9;
  const marketCap = price * shares;
  const revenue = marketCap * (0.45 + random() * 1.25);
  const netIncome = revenue * (0.04 + random() * 0.2);
  const eps = price / (14 + random() * 24);
  return {
    revenue,
    netIncome,
    freeCashFlow: netIncome * (0.55 + random() * 0.65),
    shares,
    eps,
    growth: random() * 24 - 2,
    roe: 8 + random() * 28,
    debtToEquity: 35 + random() * 170,
    cash: revenue * (0.06 + random() * 0.16),
    debt: revenue * (0.08 + random() * 0.35),
  };
}

export function getDemoFundamentals(symbol: string, quote: Quote): Fundamentals {
  if (quote.assetClass !== "Stock") return emptyFundamentals("Not available for this asset class");
  const seed = getFundamentalSeed(symbol.toUpperCase(), quote.price);
  const marketCap = quote.price * seed.shares;
  const annual = [2021, 2022, 2023, 2024].map((year, index, years) => {
    const periodsFromLatest = years.length - 1 - index;
    const factor = (1 + Math.min(seed.growth, 35) / 100) ** -periodsFromLatest;
    return {
      date: `${year}-12-31`,
      revenue: seed.revenue * factor,
      netIncome: seed.netIncome * factor,
      freeCashFlow: seed.freeCashFlow * factor,
    };
  });

  return {
    marketCap,
    peRatio: seed.eps > 0 ? quote.price / seed.eps : null,
    priceToBook: 3 + (hashSeed(symbol) % 1800) / 100,
    priceToSales: seed.revenue > 0 ? marketCap / seed.revenue : null,
    evToEbitda: 10 + (hashSeed(`${symbol}-ebitda`) % 1600) / 100,
    revenueGrowth: seed.growth,
    profitMargin: seed.revenue > 0 ? seed.netIncome / seed.revenue * 100 : null,
    returnOnEquity: seed.roe,
    debtToEquity: seed.debtToEquity,
    freeCashFlow: seed.freeCashFlow,
    totalRevenue: seed.revenue,
    netIncome: seed.netIncome,
    sharesOutstanding: seed.shares,
    eps: seed.eps,
    dividendYield: quote.assetClass === "Stock" ? 0.4 + (hashSeed(`${symbol}-yield`) % 280) / 100 : null,
    beta: 0.65 + (hashSeed(`${symbol}-beta`) % 140) / 100,
    cash: seed.cash,
    totalDebt: seed.debt,
    annual,
    source: "Synthetic demo fundamentals",
    asOf: "2024-12-31",
  };
}

export function getDemoQuote(symbol: string): Quote {
  const seed = getSeed(symbol);
  const history = generateHistory(seed);
  const recent = history.slice(-252).map((point) => point.close);
  const random = randomGenerator(`${seed.symbol}-quote`);
  const previousClose = seed.price / (1 + seed.changePercent / 100);
  return {
    symbol: seed.symbol,
    name: seed.name,
    price: seed.price,
    change: seed.price - previousClose,
    changePercent: seed.changePercent,
    currency: seed.currency,
    exchange: seed.exchange,
    assetClass: seed.assetClass,
    marketState: seed.assetClass === "Crypto" || seed.assetClass === "Currency" ? "OPEN" : "CLOSED",
    asOf: DEMO_AS_OF,
    source: "demo",
    volume: Math.round(1e6 + random() * 80e6),
    dayHigh: seed.price * 1.012,
    dayLow: seed.price * 0.988,
    fiftyTwoWeekHigh: Math.max(...recent) * 1.01,
    fiftyTwoWeekLow: Math.min(...recent) * 0.99,
    spark: history.slice(-30).map((point) => point.close),
  };
}

const rangeDays: Record<PriceRange, number> = {
  "1mo": 31,
  "3mo": 93,
  "6mo": 183,
  "1y": 366,
  "5y": 1830,
};

export function getDemoAsset(symbol: string, range: PriceRange): AssetDetails {
  const quote = getDemoQuote(symbol);
  const history = generateHistory(getSeed(symbol));
  const cutoff = new Date(DEMO_AS_OF).getTime() - rangeDays[range] * 86400000;
  return {
    quote,
    history: history.filter((point) => point.timestamp >= cutoff),
    fundamentals: getDemoFundamentals(symbol, quote),
    range,
  };
}

export function searchDemoAssets(query: string): SearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  return seeds
    .filter((seed) => seed.symbol.toLowerCase().includes(normalized) || seed.name.toLowerCase().includes(normalized))
    .slice(0, 8)
    .map((seed) => ({
      symbol: seed.symbol,
      name: seed.name,
      exchange: seed.exchange,
      assetClass: seed.assetClass,
      source: "demo" as const,
    }));
}
