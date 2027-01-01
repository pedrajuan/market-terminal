"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BriefcaseBusiness,
  Calculator,
  LayoutDashboard,
  LineChart,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import { DEFAULT_WATCHLIST, MARKET_SYMBOLS } from "@/lib/demo-data";
import { formatClock } from "@/lib/format";
import type {
  AssetDetails,
  DataMode,
  Holding,
  MarketResponse,
  PriceRange,
  Quote,
  TerminalView,
} from "@/lib/types";
import { SearchBox } from "@/components/search-box";
import { Overview } from "@/components/overview";
import { MarketsView } from "@/components/markets-view";
import { ValuationView } from "@/components/valuation-view";
import { PortfolioView } from "@/components/portfolio-view";
import { useLocalStorage } from "@/components/use-local-storage";
import { Badge, cx } from "@/components/ui";

const navigation = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  { id: "markets" as const, label: "Markets", icon: LineChart },
  { id: "valuation" as const, label: "Valuation", icon: Calculator },
  { id: "portfolio" as const, label: "Portfolio", icon: BriefcaseBusiness },
];

function validWatchlist(value: unknown) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function validHoldings(value: unknown) {
  return Array.isArray(value) && value.every((item) => {
    if (!item || typeof item !== "object") return false;
    const holding = item as Record<string, unknown>;
    return typeof holding.id === "string" && typeof holding.symbol === "string"
      && typeof holding.shares === "number" && typeof holding.averageCost === "number";
  });
}

export function Terminal() {
  const [view, setView] = useState<TerminalView>("overview");
  const [selectedSymbol, setSelectedSymbol] = useState("AAPL");
  const [range, setRange] = useState<PriceRange>("1y");
  const [watchlist, setWatchlist, watchlistReady] = useLocalStorage<string[]>("market-terminal-watchlist-v1", DEFAULT_WATCHLIST, validWatchlist);
  const [holdings, setHoldings, holdingsReady] = useLocalStorage<Holding[]>("market-terminal-holdings-v1", [], validHoldings);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [marketQuotes, setMarketQuotes] = useState<Quote[]>([]);
  const [details, setDetails] = useState<AssetDetails | null>(null);
  const [mode, setMode] = useState<DataMode>("live");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [clock, setClock] = useState<Date | null>(null);

  const allQuotes = useMemo(() => Object.values(quotes), [quotes]);
  const watchlistQuotes = useMemo(() => watchlist.map((symbol) => quotes[symbol]).filter((quote): quote is Quote => Boolean(quote)), [watchlist, quotes]);
  const visibleDetails = details && details.quote.symbol === selectedSymbol && details.range === range ? details : null;

  useEffect(() => {
    const interval = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!watchlistReady || !holdingsReady) return;
    const controller = new AbortController();

    async function fetchGroup(symbols: string[]) {
      const response = await fetch(`/api/market?symbols=${encodeURIComponent(symbols.join(","))}`, { signal: controller.signal });
      const data = await response.json() as MarketResponse & { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Market data request failed");
      return data;
    }

    async function load() {
      setLoading(true);
      setError(null);
      const workspaceSymbols = [...new Set([...watchlist, ...holdings.map((holding) => holding.symbol), selectedSymbol])].slice(0, 20);
      try {
        const [market, workspace] = await Promise.all([
          fetchGroup(MARKET_SYMBOLS),
          fetchGroup(workspaceSymbols),
        ]);
        const combined = [...market.quotes, ...workspace.quotes];
        const quoteMap = Object.fromEntries(combined.map((quote) => [quote.symbol, quote]));
        setQuotes(quoteMap);
        setMarketQuotes(MARKET_SYMBOLS.map((symbol) => quoteMap[symbol]).filter((quote): quote is Quote => Boolean(quote)));
        const modes = [market.mode, workspace.mode];
        setMode(modes.every((value) => value === "live") ? "live" : modes.every((value) => value === "demo") ? "demo" : "partial");
        setLastUpdated(new Date().toISOString());
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Unable to refresh market data");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    const initial = setTimeout(() => void load(), 0);
    const interval = setInterval(load, 60000);
    return () => {
      controller.abort();
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [watchlist, holdings, selectedSymbol, refreshIndex, watchlistReady, holdingsReady]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDetails() {
      setDetailsLoading(true);
      setDetails(null);
      try {
        const response = await fetch(`/api/asset/${encodeURIComponent(selectedSymbol)}?range=${range}`, { signal: controller.signal });
        const data = await response.json() as AssetDetails & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Asset data request failed");
        setDetails(data);
        setQuotes((current) => ({ ...current, [data.quote.symbol]: data.quote }));
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Unable to load asset research");
      } finally {
        if (!controller.signal.aborted) setDetailsLoading(false);
      }
    }
    const timeout = setTimeout(() => void loadDetails(), 0);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [selectedSymbol, range, refreshIndex]);

  function selectAsset(symbol: string) {
    const normalized = symbol.toUpperCase();
    setSelectedSymbol(normalized);
    setView("overview");
    if (!watchlist.includes(normalized) && watchlist.length < 12) {
      setWatchlist((current) => [...current, normalized]);
    }
  }

  function toggleWatchlist(symbol: string) {
    if (watchlist.includes(symbol)) {
      setWatchlist((current) => current.filter((item) => item !== symbol));
      return;
    }
    if (watchlist.length >= 12) {
      setError("Watchlist limit is 12 assets. Remove an asset before adding another.");
      return;
    }
    setWatchlist((current) => [...current, symbol]);
  }

  function addHolding(holding: Omit<Holding, "id">) {
    if (holdings.length >= 6) {
      setError("Portfolio limit is 6 lots in this free tier. Remove a lot before adding another.");
      return;
    }
    setHoldings((current) => [...current, { ...holding, id: crypto.randomUUID() }]);
    if (!watchlist.includes(holding.symbol) && watchlist.length < 12) {
      setWatchlist((current) => [...current, holding.symbol]);
    }
  }

  function refresh() {
    setRefreshing(true);
    setRefreshIndex((index) => index + 1);
  }

  const showDemoWarning = mode !== "live" || visibleDetails?.quote.source === "demo";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setView("overview")} aria-label="Market Terminal overview">
          <span className="brand-mark"><Activity size={22} /></span>
          <span className="brand-copy"><strong>MARKET</strong><small>TERMINAL</small></span>
        </button>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return <button key={item.id} className={cx("nav-button", view === item.id && "active")} onClick={() => setView(item.id)}><Icon size={18} /><span>{item.label}</span>{view === item.id && <i />}</button>;
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-status">
          <div>{showDemoWarning ? <WifiOff size={15} /> : <Wifi size={15} />}<span>{mode === "live" ? "Data connected" : mode === "partial" ? "Partial data" : "Demo mode"}</span></div>
          <p>Delayed data<br />5-minute cache</p>
        </div>
        <div className="sidebar-disclaimer"><ShieldCheck size={15} /><p>Research only.<br />Not investment advice.</p></div>
      </aside>

      <main className="terminal-main">
        <header className="topbar">
          <div className="mobile-brand"><Activity size={19} /><strong>MARKET</strong></div>
          <SearchBox onSelect={selectAsset} />
          <div className="topbar-actions">
            <div className="market-clock"><span>UTC</span><strong>{clock ? formatClock(clock) : "--:--:--"}</strong></div>
            <button className="button button-secondary refresh-button" onClick={refresh} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "spin" : ""} /><span>Refresh</span></button>
          </div>
        </header>

        <div className="content">
          {error && <div className="data-banner banner-error"><WifiOff size={16} /><span>{error}</span><button onClick={refresh}>Retry</button></div>}
          {!error && showDemoWarning && <div className="data-banner banner-warning"><WifiOff size={16} /><span>{mode === "partial" ? "Some quotes are using synthetic fallback data. Check each DEMO badge before using the analysis." : "Live data is unavailable. This workspace is showing synthetic demo data for interface testing only — not for investment decisions."}</span></div>}
          {!error && !showDemoWarning && <div className="data-banner banner-info"><Wifi size={15} /><span>Delayed Yahoo Finance data · 5-minute server cache · Verify timestamps before acting.</span><Badge tone="accent">RESEARCH MODE</Badge></div>}

          {view === "overview" && <Overview marketQuotes={marketQuotes} watchlistQuotes={watchlistQuotes} details={visibleDetails} loading={loading} detailsLoading={detailsLoading} selectedSymbol={selectedSymbol} watchlist={watchlist} range={range} mode={mode} lastUpdated={lastUpdated} onRangeChange={setRange} onSelect={selectAsset} onToggleWatchlist={toggleWatchlist} onOpenValuation={() => setView("valuation")} onViewMarkets={() => setView("markets")} />}
          {view === "markets" && <MarketsView quotes={allQuotes} selectedSymbol={selectedSymbol} watchlist={watchlist} loading={loading} onSelect={selectAsset} onToggleWatchlist={toggleWatchlist} />}
          {view === "valuation" && <ValuationView details={visibleDetails} loading={detailsLoading} quotes={watchlistQuotes} selectedSymbol={selectedSymbol} onSelectSymbol={setSelectedSymbol} />}
          {view === "portfolio" && <PortfolioView holdings={holdings} quotes={allQuotes} loading={loading} onAdd={addHolding} onRemove={(id) => setHoldings((current) => current.filter((holding) => holding.id !== id))} />}

          <footer className="terminal-footer"><span>MARKET TERMINAL · RESEARCH WORKSPACE</span><p>Data may be delayed, incomplete, or unavailable. Model outputs are educational and not personalized investment advice.</p></footer>
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          return <button key={item.id} className={cx(view === item.id && "active")} onClick={() => setView(item.id)}><Icon size={19} /><span>{item.label}</span></button>;
        })}
      </nav>
    </div>
  );
}
