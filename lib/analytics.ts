import { clamp } from "@/lib/format";

export interface TechnicalMetrics {
  rsi: number | null;
  sma50: number | null;
  sma200: number | null;
  volatility: number | null;
  maxDrawdown: number | null;
  sixMonthReturn: number | null;
}

export function simpleMovingAverage(values: number[], period: number) {
  if (period <= 0 || values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((total, value) => total + value, 0) / period;
}

export function relativeStrengthIndex(values: number[], period = 14) {
  if (period <= 0 || values.length <= period) return null;
  const changes = values.slice(1).map((value, index) => value - values[index]);
  let averageGain = 0;
  let averageLoss = 0;

  for (const change of changes.slice(0, period)) {
    averageGain += Math.max(change, 0) / period;
    averageLoss += Math.max(-change, 0) / period;
  }

  for (const change of changes.slice(period)) {
    averageGain = (averageGain * (period - 1) + Math.max(change, 0)) / period;
    averageLoss = (averageLoss * (period - 1) + Math.max(-change, 0)) / period;
  }

  if (averageLoss === 0) return averageGain === 0 ? 50 : 100;
  const relativeStrength = averageGain / averageLoss;
  return 100 - 100 / (1 + relativeStrength);
}

export function annualizedVolatility(values: number[]) {
  if (values.length < 21) return null;
  const returns = values.slice(1).map((value, index) => value / values[index] - 1);
  const sample = returns.slice(-252);
  const mean = sample.reduce((total, value) => total + value, 0) / sample.length;
  const variance = sample.reduce((total, value) => total + (value - mean) ** 2, 0) / (sample.length - 1);
  return Math.sqrt(variance) * Math.sqrt(252) * 100;
}

export function maximumDrawdown(values: number[]) {
  if (values.length < 2) return null;
  let peak = values[0];
  let worst = 0;
  for (const value of values) {
    peak = Math.max(peak, value);
    if (peak > 0) worst = Math.min(worst, value / peak - 1);
  }
  return Math.abs(worst) * 100;
}

export function periodReturn(values: number[], periods = 126) {
  if (values.length <= periods || values[values.length - periods - 1] <= 0) return null;
  return (values[values.length - 1] / values[values.length - periods - 1] - 1) * 100;
}

export function computeTechnicals(values: number[]): TechnicalMetrics {
  const clean = values.filter((value) => Number.isFinite(value) && value > 0);
  return {
    rsi: relativeStrengthIndex(clean),
    sma50: simpleMovingAverage(clean, 50),
    sma200: simpleMovingAverage(clean, 200),
    volatility: annualizedVolatility(clean),
    maxDrawdown: maximumDrawdown(clean),
    sixMonthReturn: periodReturn(clean),
  };
}

export function movingAverageSeries(values: number[], period: number) {
  return values.map((_, index) => {
    if (index + 1 < period) return null;
    const slice = values.slice(index + 1 - period, index + 1);
    return slice.reduce((total, value) => total + value, 0) / period;
  });
}

export function rangePosition(price: number, low: number | null, high: number | null) {
  if (low === null || high === null || high <= low) return null;
  return clamp(((price - low) / (high - low)) * 100, 0, 100);
}
