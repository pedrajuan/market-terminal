import { inferAssetClass } from "@/lib/demo-data";
import type { PricePoint, Quote, SearchResult } from "@/lib/types";

interface YahooChartMeta {
  regularMarketPrice?: number;
  previousClose?: number;
  chartPreviousClose?: number;
  currency?: string;
  exchangeName?: string;
  fullExchangeName?: string;
  instrumentType?: string;
  longName?: string;
  shortName?: string;
  marketState?: string;
  regularMarketTime?: number;
  regularMarketVolume?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
}

interface YahooChartResult {
  meta?: YahooChartMeta;
  timestamp?: number[];
  indicators?: {
    quote?: Array<{ close?: Array<number | null> }>;
  };
}

interface YahooChartResponse {
  chart?: {
    result?: YahooChartResult[];
    error?: { description?: string } | null;
  };
}

function finite(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isoFromSeconds(value: number | null | undefined) {
  if (!value) return null;
  const date = new Date(value * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function parseYahooChart(payload: unknown, symbol: string): { quote: Quote; history: PricePoint[] } {
  const response = payload as YahooChartResponse;
  const result = response.chart?.result?.[0];
  if (!result) {
    throw new Error(response.chart?.error?.description ?? `No chart data returned for ${symbol}`);
  }

  const meta = result.meta ?? {};
  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const history = timestamps.flatMap((timestamp, index) => {
    const close = finite(closes[index]);
    return close !== null && close > 0 ? [{ timestamp: timestamp * 1000, close }] : [];
  });
  const lastClose = history[history.length - 1]?.close ?? null;
  const price = finite(meta.regularMarketPrice) ?? lastClose;
  if (price === null || price <= 0) throw new Error(`No valid price returned for ${symbol}`);

  const previousClose = finite(meta.previousClose)
    ?? finite(meta.chartPreviousClose)
    ?? history[history.length - 2]?.close
    ?? price;
  const change = price - previousClose;
  const assetClass = inferAssetClass(symbol, meta.instrumentType);
  const asOf = isoFromSeconds(meta.regularMarketTime)
    ?? isoFromSeconds(timestamps[timestamps.length - 1])
    ?? new Date().toISOString();

  return {
    quote: {
      symbol: symbol.toUpperCase(),
      name: meta.longName ?? meta.shortName ?? symbol.toUpperCase(),
      price,
      change,
      changePercent: previousClose !== 0 ? change / previousClose * 100 : 0,
      currency: meta.currency ?? "USD",
      exchange: meta.fullExchangeName ?? meta.exchangeName ?? "Unknown",
      assetClass,
      marketState: meta.marketState ?? "UNKNOWN",
      asOf,
      source: "live",
      volume: finite(meta.regularMarketVolume),
      dayHigh: finite(meta.regularMarketDayHigh),
      dayLow: finite(meta.regularMarketDayLow),
      fiftyTwoWeekHigh: finite(meta.fiftyTwoWeekHigh),
      fiftyTwoWeekLow: finite(meta.fiftyTwoWeekLow),
      spark: history.slice(-30).map((point) => point.close),
    },
    history,
  };
}

interface YahooSearchQuote {
  symbol?: string;
  longname?: string;
  shortname?: string;
  quoteType?: string;
  typeDisp?: string;
  exchange?: string;
  fullExchangeName?: string;
}

export function parseYahooSearch(payload: unknown): SearchResult[] {
  const response = payload as { quotes?: YahooSearchQuote[] };
  const allowed = new Set(["EQUITY", "ETF", "INDEX", "CRYPTOCURRENCY", "CURRENCY", "FUTURE"]);
  return (response.quotes ?? []).flatMap((item) => {
    if (!item.symbol || !allowed.has(item.quoteType ?? "")) return [];
    return [{
      symbol: item.symbol.toUpperCase(),
      name: item.longname ?? item.shortname ?? item.symbol,
      exchange: item.fullExchangeName ?? item.exchange ?? "Unknown",
      assetClass: inferAssetClass(item.symbol, item.quoteType ?? item.typeDisp),
      source: "live" as const,
    }];
  }).slice(0, 8);
}

export interface TimeSeriesValue {
  date: string;
  value: number;
}

export type TimeSeriesMap = Record<string, TimeSeriesValue[]>;

export function parseYahooTimeseries(payload: unknown): TimeSeriesMap {
  const response = payload as { timeseries?: { result?: unknown[] } };
  const output: TimeSeriesMap = {};

  for (const rawResult of response.timeseries?.result ?? []) {
    if (!rawResult || typeof rawResult !== "object") continue;
    const result = rawResult as Record<string, unknown>;
    const meta = result.meta as { type?: unknown } | undefined;
    const metaType = Array.isArray(meta?.type) ? meta.type[0] : meta?.type;
    const key = typeof metaType === "string"
      ? metaType
      : Object.keys(result).find((candidate) => candidate !== "meta" && candidate !== "timestamp" && Array.isArray(result[candidate]));
    if (!key || !Array.isArray(result[key])) continue;

    const values = (result[key] as unknown[]).flatMap((rawEntry, index) => {
      if (!rawEntry || typeof rawEntry !== "object") return [];
      const entry = rawEntry as Record<string, unknown>;
      const reported = entry.reportedValue as { raw?: unknown } | undefined;
      const value = finite(reported?.raw);
      const timestamps = Array.isArray(result.timestamp) ? result.timestamp as unknown[] : [];
      const timestamp = finite(timestamps[index]);
      const date = typeof entry.asOfDate === "string"
        ? entry.asOfDate
        : timestamp
          ? new Date(timestamp * 1000).toISOString().slice(0, 10)
          : null;
      return value !== null && date ? [{ date, value }] : [];
    });

    if (values.length > 0) {
      output[key] = [...(output[key] ?? []), ...values].sort((a, b) => a.date.localeCompare(b.date));
    }
  }

  return output;
}
