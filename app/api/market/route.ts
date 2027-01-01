import { NextRequest, NextResponse } from "next/server";
import { getMarketData, normalizeSymbol } from "@/lib/market-data";

export async function GET(request: NextRequest) {
  const rawSymbols = request.nextUrl.searchParams.get("symbols") ?? "";
  const candidates = rawSymbols.split(",").filter(Boolean);
  const symbols = [...new Set(candidates.map((symbol) => normalizeSymbol(symbol)))];
  if (symbols.length === 0 || symbols.some((symbol) => symbol === null) || symbols.length > 20) {
    return NextResponse.json({ error: "Provide between 1 and 20 valid symbols" }, { status: 400 });
  }
  const data = await getMarketData(symbols as string[]);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
