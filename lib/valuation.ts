import { clamp } from "@/lib/format";
import type { Fundamentals } from "@/lib/types";

export interface DcfInput {
  baseFcf: number;
  growthRate: number;
  wacc: number;
  terminalGrowth: number;
  netCash: number;
  sharesOutstanding: number;
}

export interface DcfProjection {
  year: number;
  freeCashFlow: number;
  presentValue: number;
}

export interface DcfResult {
  fairValue: number;
  enterpriseValue: number;
  equityValue: number;
  terminalValuePercent: number;
  upside: number | null;
  projections: DcfProjection[];
}

export interface DcfScenarios {
  bear: DcfResult | null;
  base: DcfResult | null;
  bull: DcfResult | null;
}

export function createDefaultDcfInput(fundamentals: Fundamentals): DcfInput {
  const growth = fundamentals.revenueGrowth === null ? 8 : clamp(fundamentals.revenueGrowth, -10, 30);
  return {
    baseFcf: fundamentals.freeCashFlow === null ? 0 : fundamentals.freeCashFlow / 1e9,
    growthRate: Number(growth.toFixed(2)),
    wacc: 9,
    terminalGrowth: 2.5,
    netCash: fundamentals.cash !== null && fundamentals.totalDebt !== null
      ? (fundamentals.cash - fundamentals.totalDebt) / 1e9
      : 0,
    sharesOutstanding: fundamentals.sharesOutstanding === null ? 0 : fundamentals.sharesOutstanding / 1e9,
  };
}

export function calculateDcf(input: DcfInput, currentPrice?: number): DcfResult | null {
  const values = Object.values(input);
  if (values.some((value) => !Number.isFinite(value))) return null;
  if (input.baseFcf <= 0 || input.sharesOutstanding <= 0) return null;
  if (input.wacc <= 0 || input.wacc <= input.terminalGrowth) return null;
  if (input.growthRate <= -100 || input.terminalGrowth <= -100) return null;

  const years = 5;
  const discountRate = input.wacc / 100;
  const terminalRate = input.terminalGrowth / 100;
  const initialGrowth = input.growthRate / 100;
  const projections: DcfProjection[] = [];
  let previousFcf = input.baseFcf;
  let presentValueSum = 0;

  for (let year = 1; year <= years; year += 1) {
    const fade = (year - 1) / (years - 1);
    const growth = initialGrowth + (terminalRate - initialGrowth) * fade;
    const freeCashFlow = previousFcf * (1 + growth);
    const presentValue = freeCashFlow / (1 + discountRate) ** year;
    projections.push({ year, freeCashFlow, presentValue });
    presentValueSum += presentValue;
    previousFcf = freeCashFlow;
  }

  const terminalValue = previousFcf * (1 + terminalRate) / (discountRate - terminalRate);
  const terminalPresentValue = terminalValue / (1 + discountRate) ** years;
  const enterpriseValue = presentValueSum + terminalPresentValue;
  const equityValue = enterpriseValue + input.netCash;
  const fairValue = equityValue / input.sharesOutstanding;
  if (!Number.isFinite(fairValue) || fairValue <= 0) return null;

  return {
    fairValue,
    enterpriseValue,
    equityValue,
    terminalValuePercent: enterpriseValue > 0 ? terminalPresentValue / enterpriseValue * 100 : 0,
    upside: currentPrice && currentPrice > 0 ? (fairValue / currentPrice - 1) * 100 : null,
    projections,
  };
}

export function calculateDcfScenarios(input: DcfInput, currentPrice: number): DcfScenarios {
  return {
    bear: calculateDcf({
      ...input,
      baseFcf: input.baseFcf * 0.85,
      growthRate: input.growthRate - 5,
      wacc: input.wacc + 2,
      terminalGrowth: input.terminalGrowth - 1,
    }, currentPrice),
    base: calculateDcf(input, currentPrice),
    bull: calculateDcf({
      ...input,
      baseFcf: input.baseFcf * 1.15,
      growthRate: input.growthRate + 4,
      wacc: Math.max(input.wacc - 1, input.terminalGrowth + 1.5),
      terminalGrowth: input.terminalGrowth + 0.5,
    }, currentPrice),
  };
}

export function calculateRelativeValue(eps: number, targetPe: number, currentPrice: number) {
  if (!Number.isFinite(eps) || !Number.isFinite(targetPe) || eps <= 0 || targetPe <= 0 || currentPrice <= 0) {
    return null;
  }
  const fairValue = eps * targetPe;
  return { fairValue, upside: (fairValue / currentPrice - 1) * 100 };
}
