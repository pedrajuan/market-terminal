"use client";

import { useState, type FormEvent } from "react";
import { BriefcaseBusiness, Info, Plus, Trash2 } from "lucide-react";
import { formatPercent, formatPrice, formatQuotePrice, formatSignedMoney } from "@/lib/format";
import type { Holding, Quote } from "@/lib/types";
import { Badge, EmptyState, Panel, ProgressBar, TableSkeleton } from "@/components/ui";

export function PortfolioView({ holdings, quotes, loading, onAdd, onRemove }: {
  holdings: Holding[];
  quotes: Quote[];
  loading: boolean;
  onAdd: (holding: Omit<Holding, "id">) => void;
  onRemove: (id: string) => void;
}) {
  const [symbol, setSymbol] = useState("");
  const [shares, setShares] = useState("");
  const [averageCost, setAverageCost] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rows = holdings.map((holding) => ({
    ...holding,
    quote: quotes.find((quote) => quote.symbol === holding.symbol) ?? null,
  }));
  const usdRows = rows.filter((row) => row.quote?.currency === "USD");
  const totalValue = usdRows.reduce((total, row) => total + row.quote!.price * row.shares, 0);
  const totalCost = usdRows.reduce((total, row) => total + row.averageCost * row.shares, 0);
  const unrealized = usdRows.length > 0 ? totalValue - totalCost : null;
  const dayPnl = usdRows.length > 0 ? usdRows.reduce((total, row) => total + row.quote!.change * row.shares, 0) : null;
  const nonUsdCount = rows.filter((row) => row.quote && row.quote.currency !== "USD").length;
  const missingQuoteCount = rows.filter((row) => !row.quote).length;
  const allocationValues = new Map<string, number>();
  for (const row of usdRows) allocationValues.set(row.symbol, (allocationValues.get(row.symbol) ?? 0) + row.quote!.price * row.shares);
  const allocation = [...allocationValues.entries()]
    .map(([asset, value]) => ({ asset, value, percent: totalValue > 0 ? value / totalValue * 100 : 0 }))
    .sort((a, b) => b.value - a.value);

  function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = symbol.trim().toUpperCase();
    const shareCount = Number(shares);
    const cost = Number(averageCost);
    if (!/^[A-Z0-9^][A-Z0-9.^=_-]{0,19}$/.test(normalized)) {
      setError("Enter a valid symbol, such as AAPL, SPY, or BTC-USD.");
      return;
    }
    if (!Number.isFinite(shareCount) || shareCount <= 0 || !Number.isFinite(cost) || cost < 0) {
      setError("Shares must be positive and average cost cannot be negative.");
      return;
    }
    onAdd({ symbol: normalized, shares: shareCount, averageCost: cost });
    setSymbol("");
    setShares("");
    setAverageCost("");
    setError(null);
  }

  return (
    <div className="view-stack">
      <header className="page-header">
        <div><span className="eyebrow">LOCAL PORTFOLIO</span><h1>Portfolio</h1><p>Track cost basis, unrealized P/L, and concentration without connecting a brokerage.</p></div>
        <Badge tone="accent">BROWSER STORAGE ONLY</Badge>
      </header>

      <Panel title="Add a position" subtitle="Each submission is stored as a separate lot">
        <form className="holding-form" onSubmit={submit}>
          <label className="field"><span>Symbol</span><input value={symbol} onChange={(event) => setSymbol(event.target.value)} placeholder="AAPL" autoCapitalize="characters" /></label>
          <label className="field"><span>Shares / units</span><input type="number" min="0" step="any" value={shares} onChange={(event) => setShares(event.target.value)} placeholder="10" /></label>
          <label className="field"><span>Average cost</span><input type="number" min="0" step="any" value={averageCost} onChange={(event) => setAverageCost(event.target.value)} placeholder="185.00" /></label>
          <button className="button button-primary" type="submit"><Plus size={16} /> Add lot</button>
        </form>
        {error && <div className="form-validation"><Info size={14} />{error}</div>}
      </Panel>

      {nonUsdCount > 0 && <div className="data-banner banner-warning"><Info size={16} /><span>{nonUsdCount} non-USD {nonUsdCount === 1 ? "lot is" : "lots are"} shown per position but excluded from USD totals. Add FX conversion before using consolidated totals.</span></div>}
      {missingQuoteCount > 0 && <div className="data-banner banner-warning"><Info size={16} /><span>{missingQuoteCount} {missingQuoteCount === 1 ? "lot has" : "lots have"} no current quote and {missingQuoteCount === 1 ? "is" : "are"} excluded from consolidated totals.</span></div>}

      <div className="portfolio-summary">
        <div className="summary-card"><span>USD market value</span><strong>{usdRows.length ? formatPrice(totalValue) : "—"}</strong><small>Priced USD positions</small></div>
        <div className="summary-card"><span>USD cost basis</span><strong>{usdRows.length ? formatPrice(totalCost) : "—"}</strong><small>Average cost × units</small></div>
        <div className="summary-card"><span>Unrealized P / L</span><strong className={(unrealized ?? 0) >= 0 ? "text-positive" : "text-negative"}>{formatSignedMoney(unrealized)}</strong><small>{unrealized !== null && totalCost > 0 ? formatPercent(unrealized / totalCost * 100, 2, true) : "—"} total return</small></div>
        <div className="summary-card"><span>Day P / L</span><strong className={(dayPnl ?? 0) >= 0 ? "text-positive" : "text-negative"}>{formatSignedMoney(dayPnl)}</strong><small>Using delayed quotes</small></div>
      </div>

      <div className="portfolio-layout">
        <Panel title="Positions" subtitle={`${holdings.length} lots · not connected to a brokerage`}>
          {loading && rows.length === 0 ? <TableSkeleton rows={3} /> : rows.length === 0 ? (
            <EmptyState icon={<BriefcaseBusiness size={24} />} title="No positions yet">Add your first lot above to calculate value, return, and allocation.</EmptyState>
          ) : (
            <div className="table-wrapper">
              <table className="portfolio-table">
                <thead><tr><th>Asset</th><th className="numeric">Units</th><th className="numeric">Avg cost</th><th className="numeric">Last</th><th className="numeric">Market value</th><th className="numeric">Unrealized P / L</th><th className="numeric">Day P / L</th><th><span className="sr-only">Remove</span></th></tr></thead>
                <tbody>{rows.map((row) => {
                  const value = row.quote ? row.quote.price * row.shares : null;
                  const cost = row.averageCost * row.shares;
                  const pnl = value !== null ? value - cost : null;
                  const day = row.quote ? row.quote.change * row.shares : null;
                  return (
                    <tr key={row.id}>
                      <td><strong>{row.symbol}</strong><span className="table-subline">{row.quote?.name ?? "Quote unavailable"}</span></td>
                      <td className="numeric">{row.shares}</td>
                      <td className="numeric">{formatPrice(row.averageCost, row.quote?.currency)}</td>
                      <td className="numeric">{row.quote ? formatQuotePrice(row.quote) : "—"}</td>
                      <td className="numeric">{formatPrice(value, row.quote?.currency)}</td>
                      <td className={`numeric ${(pnl ?? 0) >= 0 ? "text-positive" : "text-negative"}`}>{formatSignedMoney(pnl, row.quote?.currency)}<span className="table-subline">{formatPercent(pnl !== null && cost > 0 ? pnl / cost * 100 : null, 1, true)}</span></td>
                      <td className={`numeric ${(day ?? 0) >= 0 ? "text-positive" : "text-negative"}`}>{formatSignedMoney(day, row.quote?.currency)}</td>
                      <td><button className="icon-button danger-button" onClick={() => onRemove(row.id)} aria-label={`Remove ${row.symbol} lot`}><Trash2 size={15} /></button></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Allocation" subtitle="Priced USD positions">
          {allocation.length === 0 ? <div className="inline-empty">Allocation appears after a USD position is priced.</div> : (
            <div className="allocation-list">{allocation.map((item) => (
              <div className="allocation-item" key={item.asset}>
                <div><strong>{item.asset}</strong><span>{formatPrice(item.value)} · {formatPercent(item.percent, 1)}</span></div>
                <ProgressBar value={item.percent} tone={item.percent > 25 ? "negative" : "accent"} />
                {item.percent > 25 && <Badge tone="warning">CONCENTRATION &gt; 25%</Badge>}
              </div>
            ))}</div>
          )}
          <p className="model-disclaimer">Allocation is based on delayed market values and excludes cash, taxes, and non-USD positions.</p>
        </Panel>
      </div>
    </div>
  );
}
