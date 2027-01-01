"use client";

import { useMemo, useState } from "react";
import { Download, SlidersHorizontal } from "lucide-react";
import type { AssetClass, Quote } from "@/lib/types";
import { MarketTable } from "@/components/market-table";
import { Badge, Panel } from "@/components/ui";

const assetClasses: Array<AssetClass | "All"> = ["All", "Stock", "ETF", "Crypto", "Index", "Commodity", "Currency"];

export function MarketsView({ quotes, selectedSymbol, watchlist, loading, onSelect, onToggleWatchlist }: {
  quotes: Quote[];
  selectedSymbol: string;
  watchlist: string[];
  loading: boolean;
  onSelect: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [assetClass, setAssetClass] = useState<AssetClass | "All">("All");
  const [sort, setSort] = useState("symbol");

  const filtered = useMemo(() => {
    const normalized = filter.trim().toLowerCase();
    return quotes
      .filter((quote) => assetClass === "All" || quote.assetClass === assetClass)
      .filter((quote) => !normalized || quote.symbol.toLowerCase().includes(normalized) || quote.name.toLowerCase().includes(normalized))
      .sort((a, b) => {
        if (sort === "change") return b.changePercent - a.changePercent;
        if (sort === "price") return b.price - a.price;
        if (sort === "volume") return (b.volume ?? 0) - (a.volume ?? 0);
        return a.symbol.localeCompare(b.symbol);
      });
  }, [quotes, filter, assetClass, sort]);

  function exportCsv() {
    const rows = [
      ["Symbol", "Name", "Type", "Price", "Currency", "Day change %", "Volume", "Source", "As of"],
      ...filtered.map((quote) => [quote.symbol, quote.name, quote.assetClass, quote.price, quote.currency, quote.changePercent, quote.volume ?? "", quote.source, quote.asOf]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "market-terminal-watchlist.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="view-stack">
      <header className="page-header">
        <div><span className="eyebrow">CROSS-ASSET MONITOR</span><h1>Markets</h1><p>Filter, sort, and export your research universe.</p></div>
        <Badge tone="accent">{quotes.length} ASSETS</Badge>
      </header>
      <Panel
        title="Instrument monitor"
        subtitle="Prices are delayed and may not be suitable for trading"
        action={<button className="button button-secondary button-small" onClick={exportCsv} disabled={filtered.length === 0}><Download size={14} /> Export CSV</button>}
      >
        <div className="market-controls">
          <label className="control-search"><span className="sr-only">Filter assets</span><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter symbol or name…" /></label>
          <label><SlidersHorizontal size={14} /><span className="sr-only">Asset class</span><select value={assetClass} onChange={(event) => setAssetClass(event.target.value as AssetClass | "All")}>{assetClasses.map((value) => <option key={value} value={value}>{value === "All" ? "All asset classes" : value}</option>)}</select></label>
          <label><span className="sr-only">Sort assets</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="symbol">Sort: Symbol</option><option value="change">Sort: Day change</option><option value="price">Sort: Price</option><option value="volume">Sort: Volume</option></select></label>
          <span className="control-count">{filtered.length} shown</span>
        </div>
        <MarketTable quotes={filtered} selectedSymbol={selectedSymbol} watchlist={watchlist} onSelect={onSelect} onToggleWatchlist={onToggleWatchlist} loading={loading} />
      </Panel>
    </div>
  );
}
