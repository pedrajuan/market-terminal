"use client";

import { Star } from "lucide-react";
import { formatCompact, formatQuotePrice } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { Badge, Change, RangeBar, Sparkline, TableSkeleton, cx } from "@/components/ui";

export function MarketTable({ quotes, selectedSymbol, watchlist, onSelect, onToggleWatchlist, loading = false, compact = false }: {
  quotes: Quote[];
  selectedSymbol?: string;
  watchlist: string[];
  onSelect: (symbol: string) => void;
  onToggleWatchlist: (symbol: string) => void;
  loading?: boolean;
  compact?: boolean;
}) {
  if (loading && quotes.length === 0) return <TableSkeleton rows={compact ? 5 : 8} />;
  if (quotes.length === 0) return <div className="table-empty">No assets match this view.</div>;

  return (
    <div className="table-wrapper">
      <table className={cx("market-table", compact && "market-table-compact")}>
        <thead>
          <tr>
            <th><span className="sr-only">Watchlist</span></th>
            <th>Asset</th>
            <th className="numeric">Last</th>
            <th className="numeric">Day</th>
            {!compact && <th className="numeric">Volume</th>}
            <th>52-week range</th>
            <th>30D trend</th>
            {!compact && <th>Type</th>}
          </tr>
        </thead>
        <tbody>
          {quotes.map((quote) => {
            const watched = watchlist.includes(quote.symbol);
            return (
              <tr key={quote.symbol} className={cx(selectedSymbol === quote.symbol && "selected-row")}>
                <td>
                  <button
                    className={cx("icon-button star-button", watched && "watched")}
                    onClick={() => onToggleWatchlist(quote.symbol)}
                    aria-label={watched ? `Remove ${quote.symbol} from watchlist` : `Add ${quote.symbol} to watchlist`}
                  >
                    <Star size={15} fill={watched ? "currentColor" : "none"} />
                  </button>
                </td>
                <td>
                  <button className="asset-button" onClick={() => onSelect(quote.symbol)}>
                    <strong>{quote.symbol}</strong>
                    <span>{quote.name}</span>
                  </button>
                </td>
                <td className="numeric price-cell">{formatQuotePrice(quote)}</td>
                <td className="numeric"><Change value={quote.changePercent} /></td>
                {!compact && <td className="numeric muted">{formatCompact(quote.volume)}</td>}
                <td><RangeBar price={quote.price} low={quote.fiftyTwoWeekLow} high={quote.fiftyTwoWeekHigh} currency={quote.currency} /></td>
                <td><Sparkline values={quote.spark} /></td>
                {!compact && <td><Badge>{quote.assetClass}</Badge></td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
