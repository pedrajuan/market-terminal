import { NextRequest, NextResponse } from "next/server";
import { getAssetDetails, normalizeSymbol } from "@/lib/market-data";
import { PRICE_RANGES, type PriceRange } from "@/lib/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> },
) {
  const { symbol: rawSymbol } = await params;
  const symbol = normalizeSymbol(rawSymbol);
  const requestedRange = request.nextUrl.searchParams.get("range") ?? "1y";
  const range = PRICE_RANGES.includes(requestedRange as PriceRange) ? requestedRange as PriceRange : "1y";
  if (!symbol) return NextResponse.json({ error: "Invalid symbol" }, { status: 400 });
  const data = await getAssetDetails(symbol, range);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
