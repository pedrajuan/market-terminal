import { describe, expect, it } from "vitest";
import { emptyFundamentals } from "@/lib/demo-data";
import {
  calculateDcf,
  calculateDcfScenarios,
  calculateRelativeValue,
  createDefaultDcfInput,
  type DcfInput,
} from "@/lib/valuation";

const validInput: DcfInput = {
  baseFcf: 10,
  growthRate: 8,
  wacc: 10,
  terminalGrowth: 2.5,
  netCash: 2,
  sharesOutstanding: 1,
};

describe("valuation", () => {
  it("discounts five years of cash flow and a terminal value", () => {
    const result = calculateDcf(validInput, 100);
    expect(result).not.toBeNull();
    expect(result?.projections).toHaveLength(5);
    expect(result?.fairValue).toBeGreaterThan(0);
    expect(result?.terminalValuePercent).toBeGreaterThan(0);
    expect(result?.terminalValuePercent).toBeLessThan(100);
    expect(result?.upside).toBeCloseTo((result!.fairValue / 100 - 1) * 100);
  });

  it("rejects invalid or misleading DCF assumptions", () => {
    expect(calculateDcf({ ...validInput, baseFcf: 0 })).toBeNull();
    expect(calculateDcf({ ...validInput, sharesOutstanding: 0 })).toBeNull();
    expect(calculateDcf({ ...validInput, wacc: 2, terminalGrowth: 2.5 })).toBeNull();
    expect(calculateDcf({ ...validInput, growthRate: Number.NaN })).toBeNull();
  });

  it("orders bear, base, and bull scenarios", () => {
    const scenarios = calculateDcfScenarios(validInput, 100);
    expect(scenarios.bear!.fairValue).toBeLessThan(scenarios.base!.fairValue);
    expect(scenarios.bull!.fairValue).toBeGreaterThan(scenarios.base!.fairValue);
  });

  it("converts reported fundamentals into billions for the form", () => {
    const fundamentals = {
      ...emptyFundamentals("test"),
      freeCashFlow: 20e9,
      sharesOutstanding: 2e9,
      cash: 5e9,
      totalDebt: 3e9,
      revenueGrowth: 12,
    };
    expect(createDefaultDcfInput(fundamentals)).toMatchObject({
      baseFcf: 20,
      sharesOutstanding: 2,
      netCash: 2,
      growthRate: 12,
    });
  });

  it("calculates an earnings-multiple cross-check", () => {
    const result = calculateRelativeValue(5, 20, 90);
    expect(result?.fairValue).toBe(100);
    expect(result?.upside).toBeCloseTo(11.1111);
    expect(calculateRelativeValue(-5, 20, 90)).toBeNull();
  });
});
