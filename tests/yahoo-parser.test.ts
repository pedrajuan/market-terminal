import { describe, expect, it } from "vitest";
import { normalizeSymbol } from "@/lib/market-data";
import { parseYahooChart, parseYahooSearch, parseYahooTimeseries } from "@/lib/yahoo-parser";

describe("market data validation and parsing", () => {
  it("accepts common Yahoo symbols and rejects unsafe values", () => {
    expect(normalizeSymbol(" aapl ")).toBe("AAPL");
    expect(normalizeSymbol("brk-b")).toBe("BRK-B");
    expect(normalizeSymbol("^gspc")).toBe("^GSPC");
    expect(normalizeSymbol("BTC-USD")).toBe("BTC-USD");
    expect(normalizeSymbol("../AAPL")).toBeNull();
    expect(normalizeSymbol("AAPL?range=5y")).toBeNull();
  });

  it("normalizes chart prices and removes missing closes", () => {
    const result = parseYahooChart({
      chart: {
        result: [{
          meta: {
            regularMarketPrice: 110,
            previousClose: 100,
            currency: "USD",
            fullExchangeName: "Nasdaq",
            longName: "Test ETF",
            instrumentType: "ETF",
            regularMarketTime: 1735689600,
            regularMarketVolume: 1234,
          },
          timestamp: [1735603200, 1735689600, 1735776000],
          indicators: { quote: [{ close: [100, null, 110] }] },
        }],
        error: null,
      },
    }, "TEST");
    expect(result.quote.price).toBe(110);
    expect(result.quote.changePercent).toBe(10);
    expect(result.quote.assetClass).toBe("ETF");
    expect(result.quote.source).toBe("live");
    expect(result.history).toHaveLength(2);
  });

  it("throws when a chart has no usable result", () => {
    expect(() => parseYahooChart({ chart: { result: [], error: { description: "Not found" } } }, "BAD")).toThrow("Not found");
  });

  it("filters search results to supported asset classes", () => {
    const results = parseYahooSearch({
      quotes: [
        { symbol: "AAPL", shortname: "Apple", quoteType: "EQUITY", exchange: "NMS" },
        { symbol: "XYZ", shortname: "Unsupported", quoteType: "MUTUALFUND" },
        { symbol: "BTC-USD", shortname: "Bitcoin", quoteType: "CRYPTOCURRENCY" },
      ],
    });
    expect(results.map((result) => result.symbol)).toEqual(["AAPL", "BTC-USD"]);
    expect(results[1].assetClass).toBe("Crypto");
  });

  it("parses reported fundamentals and sorts them by date", () => {
    const series = parseYahooTimeseries({
      timeseries: {
        result: [{
          meta: { type: ["annualTotalRevenue"] },
          annualTotalRevenue: [
            { asOfDate: "2024-12-31", reportedValue: { raw: 200 } },
            { asOfDate: "2023-12-31", reportedValue: { raw: 100 } },
          ],
        }],
      },
    });
    expect(series.annualTotalRevenue).toEqual([
      { date: "2023-12-31", value: 100 },
      { date: "2024-12-31", value: 200 },
    ]);
  });
});
