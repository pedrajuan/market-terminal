import { computeTechnicals, type TechnicalMetrics } from "@/lib/analytics";
import { formatPercent, formatPrice } from "@/lib/format";
import type { Fundamentals, Quote } from "@/lib/types";

export type ResearchSignal = "BUY" | "ACCUMULATE" | "HOLD" | "TRIM" | "SELL";
export type SignalTone = "positive" | "negative" | "neutral";

export interface DecisionRationale {
  title: string;
  detail: string;
  tone: SignalTone;
}

export interface ResearchDecision {
  score: number | null;
  signal: ResearchSignal;
  confidence: "Low" | "Medium" | "High";
  confidenceScore: number;
  upside: number | null;
  technicals: TechnicalMetrics;
  rationales: DecisionRationale[];
  risks: string[];
}

interface ScoreCategory {
  earned: number;
  available: number;
}

function signalForScore(score: number | null): ResearchSignal {
  if (score === null) return "HOLD";
  if (score >= 75) return "BUY";
  if (score >= 60) return "ACCUMULATE";
  if (score >= 42) return "HOLD";
  if (score >= 28) return "TRIM";
  return "SELL";
}

function ratingTone(value: number, positiveThreshold: number, negativeThreshold: number): SignalTone {
  if (value >= positiveThreshold) return "positive";
  if (value <= negativeThreshold) return "negative";
  return "neutral";
}

export function buildResearchDecision(
  quote: Quote,
  closes: number[],
  fundamentals: Fundamentals,
  fairValue: number | null,
): ResearchDecision {
  const technicals = computeTechnicals(closes);
  const categories: ScoreCategory[] = [];
  const rationales: DecisionRationale[] = [];
  const risks: string[] = [];
  const upside = fairValue !== null && quote.price > 0 ? (fairValue / quote.price - 1) * 100 : null;

  if (upside !== null) {
    const earned = Math.min(Math.max((upside + 20) / 50, 0), 1) * 35;
    categories.push({ earned, available: 35 });
    rationales.push({
      title: "Valuation margin",
      detail: `Base-case value ${formatPrice(fairValue, quote.currency)} implies ${formatPercent(upside, 1, true)} versus price.`,
      tone: ratingTone(upside, 15, -10),
    });
    if (upside < -10) risks.push("Price is above the base-case model value");
  }

  let trendEarned = 0;
  let trendAvailable = 0;
  if (technicals.sma200 !== null) {
    trendAvailable += 10;
    const above = quote.price >= technicals.sma200;
    trendEarned += above ? 10 : 0;
    rationales.push({
      title: "Primary trend",
      detail: `Price is ${above ? "above" : "below"} the 200-day average (${formatPrice(technicals.sma200, quote.currency)}).`,
      tone: above ? "positive" : "negative",
    });
    if (!above) risks.push("Price is below its 200-day moving average");
  }
  if (technicals.sma50 !== null) {
    trendAvailable += 7;
    const above = quote.price >= technicals.sma50;
    trendEarned += above ? 7 : 0;
  }
  if (technicals.sma50 !== null && technicals.sma200 !== null) {
    trendAvailable += 8;
    trendEarned += technicals.sma50 >= technicals.sma200 ? 8 : 0;
  }
  if (trendAvailable > 0) categories.push({ earned: trendEarned, available: trendAvailable });

  let momentumEarned = 0;
  let momentumAvailable = 0;
  if (technicals.rsi !== null) {
    momentumAvailable += 16;
    const rsi = technicals.rsi;
    const earned = rsi < 30 ? 12 : rsi <= 55 ? 16 : rsi <= 70 ? 12 : 4;
    momentumEarned += earned;
    rationales.push({
      title: "Momentum",
      detail: `14-day RSI is ${rsi.toFixed(1)}, ${rsi > 70 ? "in overbought territory" : rsi < 30 ? "in oversold territory" : "inside the neutral range"}.`,
      tone: rsi > 70 ? "negative" : rsi < 30 ? "neutral" : "positive",
    });
    if (rsi > 70) risks.push("RSI above 70 suggests overbought conditions");
    if (rsi < 30) risks.push("RSI below 30 can signal falling momentum, not an automatic rebound");
  }
  if (technicals.sixMonthReturn !== null) {
    momentumAvailable += 4;
    momentumEarned += technicals.sixMonthReturn > 0 ? 4 : 0;
  }
  if (momentumAvailable > 0) categories.push({ earned: momentumEarned, available: momentumAvailable });

  let qualityEarned = 0;
  let qualityAvailable = 0;
  if (fundamentals.freeCashFlow !== null) {
    qualityAvailable += 5;
    qualityEarned += fundamentals.freeCashFlow > 0 ? 5 : 0;
    if (fundamentals.freeCashFlow <= 0) risks.push("Latest annual free cash flow is negative");
  }
  if (fundamentals.profitMargin !== null) {
    qualityAvailable += 5;
    qualityEarned += fundamentals.profitMargin >= 10 ? 5 : fundamentals.profitMargin >= 0 ? 2 : 0;
  }
  if (fundamentals.returnOnEquity !== null) {
    qualityAvailable += 5;
    qualityEarned += fundamentals.returnOnEquity >= 12 ? 5 : fundamentals.returnOnEquity >= 0 ? 2 : 0;
  }
  if (fundamentals.debtToEquity !== null) {
    qualityAvailable += 5;
    qualityEarned += fundamentals.debtToEquity <= 100 ? 5 : fundamentals.debtToEquity <= 200 ? 2 : 0;
    if (fundamentals.debtToEquity > 200) risks.push("Debt-to-equity is above 200%");
  }
  if (qualityAvailable > 0) categories.push({ earned: qualityEarned, available: qualityAvailable });

  const available = categories.reduce((total, category) => total + category.available, 0);
  const earned = categories.reduce((total, category) => total + category.earned, 0);
  const score = available > 0 ? Math.round(earned / available * 100) : null;
  const historyFactor = closes.length >= 200 ? 1 : closes.length >= 50 ? 0.8 : 0.5;
  const confidenceScore = Math.round(available * historyFactor);
  const confidence = confidenceScore >= 75 ? "High" : confidenceScore >= 45 ? "Medium" : "Low";

  if (technicals.volatility !== null && technicals.volatility > 40) {
    risks.push(`Annualized volatility is elevated at ${formatPercent(technicals.volatility, 1)}`);
  }
  if (technicals.maxDrawdown !== null && technicals.maxDrawdown > 35) {
    risks.push(`Historical maximum drawdown reached ${formatPercent(technicals.maxDrawdown, 1)}`);
  }
  if (available < 60) risks.push("Limited fundamental or price history reduces conviction");
  if (quote.source === "demo") risks.push("Demo data must not be used for an investment decision");

  return {
    score,
    signal: signalForScore(score),
    confidence,
    confidenceScore,
    upside,
    technicals,
    rationales: rationales.slice(0, 4),
    risks: [...new Set(risks)].slice(0, 5),
  };
}
