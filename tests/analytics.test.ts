import { describe, expect, it } from "vitest";
import {
  annualizedVolatility,
  maximumDrawdown,
  periodReturn,
  rangePosition,
  relativeStrengthIndex,
  simpleMovingAverage,
} from "@/lib/analytics";

describe("technical analytics", () => {
  it("calculates simple moving averages only with enough observations", () => {
    expect(simpleMovingAverage([1, 2, 3, 4], 3)).toBe(3);
    expect(simpleMovingAverage([1, 2], 3)).toBeNull();
  });

  it("handles rising, falling, and flat RSI series", () => {
    const rising = Array.from({ length: 40 }, (_, index) => index + 1);
    const falling = [...rising].reverse();
    expect(relativeStrengthIndex(rising)).toBe(100);
    expect(relativeStrengthIndex(falling)).toBe(0);
    expect(relativeStrengthIndex(Array.from({ length: 40 }, () => 10))).toBe(50);
  });

  it("annualizes volatility and measures drawdown", () => {
    expect(annualizedVolatility([1, 2, 3])).toBeNull();
    expect(annualizedVolatility([100, 101, 99, 102, 98, 103, 97, 104, 96, 105, 95, 106, 94, 107, 93, 108, 92, 109, 91, 110, 90, 111])).toBeGreaterThan(0);
    expect(maximumDrawdown([100, 120, 60, 90])).toBe(50);
  });

  it("calculates period returns and clamps range positions", () => {
    expect(periodReturn([100, 100, 100, 110], 2)).toBeCloseTo(10);
    expect(rangePosition(150, 100, 200)).toBe(50);
    expect(rangePosition(250, 100, 200)).toBe(100);
    expect(rangePosition(50, 100, 200)).toBe(0);
  });
});
