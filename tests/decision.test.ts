import { describe, expect, it } from "vitest";
import { buildResearchDecision } from "@/lib/decision";
import { emptyFundamentals } from "@/lib/demo-data";
import type { Quote } from "@/lib/types";

function quote(price: number, source: "live" | "demo" = "live"): Quote {
  return {
    symbol: "TEST",
    name: "Test Company",
    price,
    change: 0,
    changePercent: 0,
    currency: "USD",
    exchange: "Test",
    assetClass: "Stock",
    marketState: "CLOSED",
    asOf: "2025-01-01T00:00:00.000Z",
    source,
    volume: 1000,
    dayHigh: price,
    dayLow: price,
    fiftyTwoWeekHigh: price,
    fiftyTwoWeekLow: price,
    spark: [],
  };
}

const positiveFundamentals = {
  ...emptyFundamentals("test"),
  freeCashFlow: 10e9,
  profitMargin: 20,
  returnOnEquity: 18,
  debtToEquity: 50,
};

describe("research decision", () => {
  it("rewards value, upward trend, momentum, and quality", () => {
    const closes = Array.from({ length: 260 }, (_, index) => 50 + index * 0.2);
    const decision = buildResearchDecision(quote(102), closes, positiveFundamentals, 130);
    expect(decision.score).toBeGreaterThanOrEqual(75);
    expect(decision.signal).toBe("BUY");
    expect(decision.confidence).toBe("High");
    expect(decision.rationales.length).toBeGreaterThan(0);
  });

  it("surfaces downside trend, valuation, and quality risks", () => {
    const closes = Array.from({ length: 260 }, (_, index) => 120 - index * 0.25);
    const fundamentals = {
      ...emptyFundamentals("test"),
      freeCashFlow: -2e9,
      profitMargin: -5,
      returnOnEquity: -8,
      debtToEquity: 280,
    };
    const decision = buildResearchDecision(quote(55), closes, fundamentals, 40);
    expect(decision.score).toBeLessThan(42);
    expect(decision.risks.length).toBeGreaterThan(2);
  });

  it("lowers confidence when fundamentals are unavailable", () => {
    const closes = Array.from({ length: 260 }, (_, index) => 80 + index * 0.1);
    const decision = buildResearchDecision(quote(106), closes, emptyFundamentals("test"), null);
    expect(decision.confidence).toBe("Medium");
    expect(decision.risks).toContain("Limited fundamental or price history reduces conviction");
  });

  it("always blocks demo output from being treated as live research", () => {
    const closes = Array.from({ length: 260 }, (_, index) => 80 + index * 0.1);
    const decision = buildResearchDecision(quote(106, "demo"), closes, positiveFundamentals, 130);
    expect(decision.risks).toContain("Demo data must not be used for an investment decision");
  });
});
