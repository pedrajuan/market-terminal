"use client";

import { Star } from "lucide-react";
import { formatCompact, formatDateTime, formatNumber, formatPercent, formatPrice, formatQuotePrice } from "@/lib/format";
import { PRICE_RANGES, type AssetDetails, type PriceRange } from "@/lib/types";
import { PriceChart } from "@/components/price-chart";
import { DecisionPanel } from "@/components/decision-panel";
import { Badge, Change, Metric, Panel, RangeBar, SourceBadge, cx } from "@/components/ui";

const rangeLabels: Record<PriceRange, string> = {
  "1mo": "1M",
  "3mo": "3M",
  "6mo": "6M",
  "1y": "1Y",
  "5y": "5Y",
};

export function AssetView({ details, range, onRangeChange, loading, watched, onToggleWatchlist, onOpenValuation }: {
  details: AssetDetails;
  range: PriceRange;
  onRangeChange: (range: PriceRange) => void;
  loading: boolean;
  watched: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onOpenValuation: () => void;
}) {
  const { quote, fundamentals, history } = details;
  const performance = history.length > 1 ? (history[history.length - 1].close / history[0].close - 1) * 100 : null;
  const previousClose = quote.price - quote.change;

  return (
    <div className="asset-view" aria-busy={loading}>
      <div className="asset-heading">
        <div className="asset-identity">
          <div className="asset-title-line">
            <h2>{quote.symbol}</h2>
            <Badge>{quote.assetClass}</Badge>
            <SourceBadge source={quote.source} />
            <button
              className={cx("icon-button star-button", watched && "watched")}
              onClick={() => onToggleWatchlist(quote.symbol)}
              aria-label={watched ? `Remove ${quote.symbol} from watchlist` : `Add ${quote.symbol} to watchlist`}
            >
              <Star size={18} fill={watched ? "currentColor" : "none"} />
            </button>
          </div>
          <p>{quote.name}</p>
          <span>{quote.exchange} · {quote.marketState.replaceAll("_", " ")} · As of {formatDateTime(quote.asOf)}</span>
        </div>
        <div className="asset-price">
          <strong>{formatQuotePrice(quote)}</strong>
          <div><Change value={quote.changePercent} /><span className={quote.change >= 0 ? "text-positive" : "text-negative"}>{formatPrice(Math.abs(quote.change), quote.currency)} today</span></div>
        </div>
      </div>

      <div className="asset-layout">
        <Panel
          title="Price action"
          subtitle={formatPercent(performance, 2, true) + " over selected range"}
          action={
            <div className="range-selector" aria-label="Chart range">
              {PRICE_RANGES.map((value) => (
                <button key={value} className={cx(range === value && "active")} onClick={() => onRangeChange(value)}>{rangeLabels[value]}</button>
              ))}
            </div>
          }
          className={cx("chart-panel", loading && "panel-loading")}
        >
          <PriceChart history={history} currency={quote.currency} />
        </Panel>
        <DecisionPanel details={details} onOpenValuation={onOpenValuation} />
      </div>

      <Panel title="Key statistics" subtitle={`${fundamentals.source}${fundamentals.asOf ? ` · ${formatDateTime(fundamentals.asOf)}` : ""}`}>
        <div className="stats-grid">
          <Metric label="Previous close" value={formatPrice(previousClose, quote.currency)} />
          <Metric label="Day range" value={`${formatPrice(quote.dayLow, quote.currency, false)} – ${formatPrice(quote.dayHigh, quote.currency, false)}`} />
          <Metric label="Volume" value={formatCompact(quote.volume)} />
          <Metric label="Market cap" value={formatCompact(fundamentals.marketCap, quote.currency)} />
          <Metric label="52-week range" value={<RangeBar price={quote.price} low={quote.fiftyTwoWeekLow} high={quote.fiftyTwoWeekHigh} currency={quote.currency} />} />
          <Metric label="P / E ratio" value={formatNumber(fundamentals.peRatio)} />
          <Metric label="EPS (annual)" value={formatPrice(fundamentals.eps, quote.currency)} />
          <Metric label="Revenue growth" value={formatPercent(fundamentals.revenueGrowth, 1, true)} />
          <Metric label="Profit margin" value={formatPercent(fundamentals.profitMargin, 1)} />
          <Metric label="Return on equity" value={formatPercent(fundamentals.returnOnEquity, 1)} />
          <Metric label="Debt / equity" value={formatPercent(fundamentals.debtToEquity, 1)} />
          <Metric label="Free cash flow" value={formatCompact(fundamentals.freeCashFlow, quote.currency)} />
        </div>
      </Panel>

      <Panel title="Annual fundamentals" subtitle="Reported fiscal-year values · verify against original filings">
        {fundamentals.annual.length > 0 ? (
          <div className="table-wrapper">
            <table className="fundamental-table">
              <thead><tr><th>Fiscal year</th><th className="numeric">Revenue</th><th className="numeric">Net income</th><th className="numeric">Free cash flow</th><th className="numeric">Net margin</th></tr></thead>
              <tbody>
                {fundamentals.annual.map((point) => (
                  <tr key={point.date}>
                    <td>{point.date.slice(0, 4)}</td>
                    <td className="numeric">{formatCompact(point.revenue, quote.currency)}</td>
                    <td className="numeric">{formatCompact(point.netIncome, quote.currency)}</td>
                    <td className={cx("numeric", (point.freeCashFlow ?? 0) < 0 ? "text-negative" : "text-positive")}>{formatCompact(point.freeCashFlow, quote.currency)}</td>
                    <td className="numeric">{formatPercent(point.revenue && point.netIncome !== null ? point.netIncome / point.revenue * 100 : null, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="inline-empty">Annual fundamentals are not available for this asset or data provider. You can still enter normalized assumptions in the valuation lab.</div>
        )}
      </Panel>
    </div>
  );
}
