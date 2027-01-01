"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Search } from "lucide-react";
import type { SearchResponse, SearchResult } from "@/lib/types";
import { Badge, cx } from "@/components/ui";

export function SearchBox({ onSelect }: { onSelect: (symbol: string) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mode, setMode] = useState<SearchResponse["mode"]>("live");
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if ((event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    function handleClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", handleShortcut);
    document.addEventListener("mousedown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleShortcut);
      document.removeEventListener("mousedown", handleClick);
    };
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const data = await response.json() as SearchResponse;
        setResults(data.results);
        setMode(data.mode);
        setActiveIndex(0);
        setOpen(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 260);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  function choose(symbol: string) {
    onSelect(symbol);
    setQuery("");
    setResults([]);
    setOpen(false);
    inputRef.current?.blur();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(results[activeIndex].symbol);
    }
  }

  return (
    <div className="search-wrapper" ref={wrapperRef}>
      <Search size={17} className="search-icon" aria-hidden="true" />
      <input
        ref={inputRef}
        value={query}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          if (!value.trim()) {
            setResults([]);
            setLoading(false);
            setOpen(false);
          }
        }}
        onFocus={() => query && setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search symbol or company…"
        aria-label="Search stocks, ETFs, and crypto"
        role="combobox"
        aria-expanded={open}
        aria-controls="market-search-results"
        aria-autocomplete="list"
        aria-activedescendant={open && results[activeIndex] ? `search-${results[activeIndex].symbol}` : undefined}
      />
      {loading ? <LoaderCircle size={16} className="search-spinner spin" /> : <kbd>⌘ K</kbd>}
      {open && query && (
        <div className="search-results" id="market-search-results" role="listbox">
          <div className="search-results-meta">
            <span>{loading ? "Searching…" : `${results.length} results`}</span>
            {mode === "demo" && <Badge tone="warning">DEMO RESULTS</Badge>}
          </div>
          {!loading && results.length === 0 && <div className="search-no-results">No matching assets found.</div>}
          {results.map((result, index) => (
            <button
              id={`search-${result.symbol}`}
              role="option"
              aria-selected={index === activeIndex}
              className={cx("search-result", index === activeIndex && "active")}
              key={result.symbol}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(result.symbol)}
            >
              <span className="search-result-symbol">{result.symbol}</span>
              <span className="search-result-name">{result.name}<small>{result.exchange} · {result.assetClass}</small></span>
              <Badge tone={result.source === "live" ? "accent" : "warning"}>{result.source === "live" ? "DELAYED" : "DEMO"}</Badge>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
