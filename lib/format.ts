import type { Quote } from "@/lib/types";

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function formatNumber(value: number | null | undefined, maximumFractionDigits = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

export function formatPrice(value: number | null | undefined, currency = "USD", withCurrency = true) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const maximumFractionDigits = Math.abs(value) < 1 ? 4 : 2;
  if (!withCurrency) return formatNumber(value, maximumFractionDigits);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits,
      minimumFractionDigits: Math.abs(value) < 1 ? 2 : 2,
    }).format(value);
  } catch {
    return `${formatNumber(value, maximumFractionDigits)} ${currency}`;
  }
}

export function formatQuotePrice(quote: Pick<Quote, "price" | "currency" | "assetClass">) {
  return formatPrice(quote.price, quote.currency, quote.assetClass !== "Index");
}

export function formatCompact(value: number | null | undefined, currency?: string) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
  if (!currency) return formatted;
  try {
    const symbol = new Intl.NumberFormat("en-US", { style: "currency", currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value;
    return symbol ? `${symbol}${formatted}` : `${formatted} ${currency}`;
  } catch {
    return `${formatted} ${currency}`;
  }
}

export function formatPercent(value: number | null | undefined, digits = 2, signed = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const sign = signed && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatSignedMoney(value: number | null | undefined, currency = "USD") {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatPrice(Math.abs(value), currency)}`;
}

export function formatDate(value: number | string | Date, includeYear = true) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: includeYear ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(date);
}

export function formatDateTime(value: number | string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

export function formatClock(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date);
}

export function changeTone(value: number | null | undefined) {
  if (value === null || value === undefined || value === 0) return "neutral";
  return value > 0 ? "positive" : "negative";
}
