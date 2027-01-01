import {
  emptyFundamentals,
  getDemoAsset,
  getDemoQuote,
  searchDemoAssets,
} from "@/lib/demo-data";
import type {
  AssetDetails,
  Fundamentals,
  MarketResponse,
  PriceRange,
  Quote,
  SearchResponse,
} from "@/lib/types";
import {
  parseYahooChart,
  parseYahooSearch,
  parseYahooTimeseries,
  type TimeSeriesMap,
} from "@/lib/yahoo-parser";

const CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart";
const SEARCH_URL = "https://query1.finance.yahoo.com/v1/finance/search";
const TIMESERIES_URL = "https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries";

const valuationTypes = [
  "trailingMarketCap",
  "trailingPeRatio",
  "trailingPbRatio",
  "trailingPsRatio",
  "trailingEvEbitdaRatio",
];

const incomeTypes = [
  "annualTotalRevenue",
  "quarterlyTotalRevenue",
  "annualNetIncome",
  "quarterlyNetIncome",
  "annualDilutedEPS",
  "annualOperatingCashFlow",
  "annualCapitalExpenditure",
  "annualFreeCashFlow",
  "annualDilutedAverageShares",
];

const balanceSheetTypes = [
  "annualCashAndCashEquivalents",
  "annualTotalDebt",
  "annualStockholdersEquity",
  "annualTotalAssets",
];

export function normalizeSymbol(value: string) {
  const symbol = value.trim().toUpperCase();
  return /^[A-Z0-9^][A-Z0-9.^=_-]{0,19}$/.test(symbol) ? symbol : null;
}

function demoMode() {
  return process.env.MARKET_DATA_MODE === "demo";
}

async function fetchJson(url: URL) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; MarketTerminal/1.0)",
    },
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Market data request failed with status ${response.status}`);
  return response.json() as Promise<unknown>;
}

async function fetchChart(symbol: string, range: string) {
  const url = new URL(`${CHART_URL}/${encodeURIComponent(symbol)}`);
  url.searchParams.set("range", range);
  url.searchParams.set("interval", "1d");
  url.searchParams.set("includePrePost", "false");
  return parseYahooChart(await fetchJson(url), symbol);
}

async function fetchTimeseries(symbol: string, types: string[]) {
  const url = new URL(`${TIMESERIES_URL}/${encodeURIComponent(symbol)}`);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("type", types.join(","));
  return parseYahooTimeseries(await fetchJson(url));
}

function latest(series: TimeSeriesMap, type: string) {
  const values = series[type];
  return values && values.length > 0 ? values[values.length - 1].value : null;
}

function valueOnDate(series: TimeSeriesMap, type: string, date: string) {
  return series[type]?.find((point) => point.date === date)?.value ?? null;
}

function annualGrowth(series: TimeSeriesMap, type: string) {
  const values = series[type];
  if (!values || values.length < 2) return null;
  const current = values[values.length - 1].value;
  const previous = values[values.length - 2].value;
  return previous !== 0 ? (current / previous - 1) * 100 : null;
}

function buildFundamentals(series: TimeSeriesMap): Fundamentals {
  const revenue = latest(series, "annualTotalRevenue");
  const netIncome = latest(series, "annualNetIncome");
  const operatingCashFlow = latest(series, "annualOperatingCashFlow");
  const capitalExpenditure = latest(series, "annualCapitalExpenditure");
  const reportedFcf = latest(series, "annualFreeCashFlow");
  const freeCashFlow = reportedFcf ?? (operatingCashFlow !== null && capitalExpenditure !== null
    ? operatingCashFlow + capitalExpenditure
    : null);
  const equity = latest(series, "annualStockholdersEquity");
  const debt = latest(series, "annualTotalDebt");
  const revenueSeries = series.annualTotalRevenue ?? [];
  const incomeSeries = series.annualNetIncome ?? [];
  const fcfSeries = series.annualFreeCashFlow ?? [];
  const dates = [...new Set([
    ...revenueSeries.map((point) => point.date),
    ...incomeSeries.map((point) => point.date),
    ...fcfSeries.map((point) => point.date),
  ])].sort().slice(-5);
  const hasValues = Object.keys(series).length > 0;

  return {
    marketCap: latest(series, "trailingMarketCap"),
    peRatio: latest(series, "trailingPeRatio"),
    priceToBook: latest(series, "trailingPbRatio"),
    priceToSales: latest(series, "trailingPsRatio"),
    evToEbitda: latest(series, "trailingEvEbitdaRatio"),
    revenueGrowth: annualGrowth(series, "annualTotalRevenue"),
    profitMargin: revenue !== null && netIncome !== null && revenue !== 0 ? netIncome / revenue * 100 : null,
    returnOnEquity: netIncome !== null && equity !== null && equity !== 0 ? netIncome / equity * 100 : null,
    debtToEquity: debt !== null && equity !== null && equity !== 0 ? debt / equity * 100 : null,
    freeCashFlow,
    totalRevenue: revenue,
    netIncome,
    sharesOutstanding: latest(series, "annualDilutedAverageShares"),
    eps: latest(series, "annualDilutedEPS"),
    dividendYield: null,
    beta: null,
    cash: latest(series, "annualCashAndCashEquivalents"),
    totalDebt: debt,
    annual: dates.map((date) => ({
      date,
      revenue: valueOnDate(series, "annualTotalRevenue", date),
      netIncome: valueOnDate(series, "annualNetIncome", date),
      freeCashFlow: valueOnDate(series, "annualFreeCashFlow", date),
    })),
    source: hasValues ? "Yahoo Finance fundamentals" : "No fundamentals returned",
    asOf: dates[dates.length - 1] ?? null,
  };
}

async function getLiveFundamentals(symbol: string) {
  const results = await Promise.allSettled([
    fetchTimeseries(symbol, valuationTypes),
    fetchTimeseries(symbol, incomeTypes),
    fetchTimeseries(symbol, balanceSheetTypes),
  ]);
  const series: TimeSeriesMap = {};
  for (const result of results) {
    if (result.status === "fulfilled") Object.assign(series, result.value);
  }
  return Object.keys(series).length > 0 ? buildFundamentals(series) : emptyFundamentals();
}

async function getLiveQuote(symbol: string): Promise<Quote> {
  return (await fetchChart(symbol, "3mo")).quote;
}

async function getLiveAsset(symbol: string, range: PriceRange): Promise<AssetDetails> {
  const { quote, history } = await fetchChart(symbol, range);
  let fundamentals = emptyFundamentals("Not available for this asset class");
  if (quote.assetClass === "Stock") {
    try {
      fundamentals = await getLiveFundamentals(symbol);
    } catch {
      fundamentals = emptyFundamentals("Fundamentals temporarily unavailable");
    }
  }
  return { quote, history, fundamentals, range };
}

export async function getMarketData(symbols: string[]): Promise<MarketResponse> {
  if (demoMode()) {
    return {
      quotes: symbols.map(getDemoQuote),
      errors: [],
      mode: "demo",
      asOf: new Date().toISOString(),
    };
  }

  const results = await Promise.all(symbols.map(async (symbol) => {
    try {
      return { quote: await getLiveQuote(symbol), error: null };
    } catch {
      return {
        quote: getDemoQuote(symbol),
        error: { symbol, message: "Live data unavailable; showing a synthetic demo snapshot" },
      };
    }
  }));
  const errors = results.flatMap((result) => result.error ? [result.error] : []);
  const liveCount = results.length - errors.length;
  return {
    quotes: results.map((result) => result.quote),
    errors,
    mode: errors.length === 0 ? "live" : liveCount === 0 ? "demo" : "partial",
    asOf: new Date().toISOString(),
  };
}

export async function getAssetDetails(symbol: string, range: PriceRange): Promise<AssetDetails> {
  if (demoMode()) return getDemoAsset(symbol, range);
  try {
    return await getLiveAsset(symbol, range);
  } catch {
    return getDemoAsset(symbol, range);
  }
}

export async function searchMarket(query: string): Promise<SearchResponse> {
  if (demoMode()) return { results: searchDemoAssets(query), mode: "demo" };
  try {
    const url = new URL(SEARCH_URL);
    url.searchParams.set("q", query);
    url.searchParams.set("quotesCount", "10");
    url.searchParams.set("newsCount", "0");
    return { results: parseYahooSearch(await fetchJson(url)), mode: "live" };
  } catch {
    return { results: searchDemoAssets(query), mode: "demo" };
  }
}
