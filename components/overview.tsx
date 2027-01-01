"use client";

import { Activity, ArrowRight, Database, TrendingUp } from "lucide-react";
import { formatCompact, formatDateTime, formatPercent, formatQuotePrice } from "@/lib/format";
import type { AssetDetails, DataMode, PriceRange, Quote } from "@/lib/types";
import { AssetView } from "@/components/asset-view";
import { MarketTable } from "@/components/market-table";
import { Badge, Change, Panel, ProgressBar, Sparkline, TableSkeleton } from "@/components/ui";

export function Overview({ marketQuotes, watchlistQuotes, details, loading, detailsLoading, selectedSymbol, watchlist, range, mode, lastUpdated, onRangeChange, onSelect, onToggleWatchlist, onOpenValuation, onViewMarkets }: {
  marketQuotes: Quote[];
  watchlistQuotes: Quote[];
  details: AssetDetails | null;
  loading: boolean;
  detailsLoading: boolean;
  selectedSymbol: string;
  watchlist: string[];
  range: PriceRange;
  mode: DataMode;
  lastUpdated: string | null;
  onRangeChange: (range: PriceRange) => void;
  onSelect: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
  onOpenValuation: () => void;
  onViewMarkets: () => void;
}) {
  const advancers = watchlistQuotes.filter((quote) => quote.change > 0).length;
  const decliners = watchlistQuotes.filter((quote) => quote.change < 0).length;
  const averageMove = watchlistQuotes.length > 0
    ? watchlistQuotes.reduce((total, quote) => total + quote.changePercent, 0) / watchlistQuotes.length
    : null;
  const mostActive = [...watchlistQuotes].sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent)).slice(0, 4);
  const advancingShare = advancers + decliners > 0 ? advancers / (advancers + decliners) * 100 : 0;

  return (
    <div className="view-stack">
      <header className="page-header">
        <div><span className="eyebrow">RESEARCH WORKSPACE</span><h1>Market overview</h1><p>Cross-asset prices, technicals, and valuation in one focused terminal.</p></div>
        <Badge tone="accent"><Activity size={13} /> MULTI-ASSET</Badge>
      </header>

      <div className="market-grid">
        {loading && marketQuotes.length === 0 && Array.from({ length: 6 }, (_, index) => <div className="market-card skeleton-card" key={index}><span /><strong /><span /></div>)}
        {marketQuotes.map((quote) => (
          <button className="market-card" key={quote.symbol} onClick={() => onSelect(quote.symbol)}>
            <div className="market-card-top"><span>{quote.symbol.replace("^", "")}</span><Sparkline values={quote.spark.slice(-16)} width={72} height={26} /></div>
            <strong>{formatQuotePrice(quote)}</strong>
            <div><span>{quote.name}</span><Change value={quote.changePercent} /></div>
          </button>
        ))}
      </div>

      <div className="overview-grid">
        <Panel title="Watchlist" subtitle={`${watchlistQuotes.length} instruments · select an asset for deep research`} action={<button className="text-button" onClick={onViewMarkets}>View all <ArrowRight size={14} /></button>}>
          <MarketTable quotes={watchlistQuotes} selectedSymbol={selectedSymbol} watchlist={watchlist} onSelect={onSelect} onToggleWatchlist={onToggleWatchlist} loading={loading} compact />
        </Panel>
        <div className="overview-side">
          <Panel title="Market pulse" subtitle="Watchlist breadth">
            <div className="breadth-header"><div><strong>{advancers}</strong><span>Advancers</span></div><div><strong>{decliners}</strong><span>Decliners</span></div><div><strong>{formatPercent(averageMove, 2, true)}</strong><span>Average move</span></div></div>
            <ProgressBar value={advancingShare} tone={advancingShare >= 50 ? "positive" : "negative"} />
            <div className="breadth-labels"><span>{advancingShare.toFixed(0)}% advancing</span><span>{(100 - advancingShare).toFixed(0)}% declining</span></div>
            <div className="active-list">
              <h3><TrendingUp size={14} /> Most active today</h3>
              {mostActive.map((quote) => (
                <button key={quote.symbol} onClick={() => onSelect(quote.symbol)}><span><strong>{quote.symbol}</strong><small>{formatQuotePrice(quote)}</small></span><Change value={quote.changePercent} /></button>
              ))}
            </div>
          </Panel>
          <Panel title="Data quality" subtitle="Know what you are looking at">
            <div className="data-quality-row"><Database size={16} /><div><strong>{mode === "live" ? "Yahoo Finance" : mode === "partial" ? "Mixed sources" : "Offline demo"}</strong><span>{mode === "live" ? "Delayed quotes · 5-minute server cache" : "Synthetic fallback is clearly labeled"}</span></div><Badge tone={mode === "live" ? "accent" : "warning"}>{mode.toUpperCase()}</Badge></div>
            <p className="data-timestamp">Last workspace refresh<br />{lastUpdated ? formatDateTime(lastUpdated) : "—"}</p>
            <p className="data-timestamp">Watchlist volume<br />{formatCompact(watchlistQuotes.reduce((total, quote) => total + (quote.volume ?? 0), 0))}</p>
          </Panel>
        </div>
      </div>

      {details ? (
        <AssetView details={details} range={range} onRangeChange={onRangeChange} loading={detailsLoading} watched={watchlist.includes(selectedSymbol)} onToggleWatchlist={onToggleWatchlist} onOpenValuation={onOpenValuation} />
      ) : (
        <Panel title="Asset research"><TableSkeleton rows={4} /></Panel>
      )}
      {detailsLoading && details && <span className="sr-only">Refreshing asset research</span>}
    </div>
  );
}
