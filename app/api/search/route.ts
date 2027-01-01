import { NextRequest, NextResponse } from "next/server";
import { searchMarket } from "@/lib/market-data";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 60);
  if (query.length < 1) return NextResponse.json({ error: "Enter a symbol or company name" }, { status: 400 });
  const data = await searchMarket(query);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
