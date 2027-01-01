"use client";

import { useMemo, useState } from "react";
import { Calculator, Info, Scale } from "lucide-react";
import { formatCompact, formatPercent, formatPrice } from "@/lib/format";
import {
  calculateDcf,
  calculateDcfScenarios,
  calculateRelativeValue,
  createDefaultDcfInput,
  type DcfInput,
  type DcfResult,
} from "@/lib/valuation";
import type { AssetDetails, Quote } from "@/lib/types";
import { Badge, Change, Metric, Panel, ProgressBar, TableSkeleton, cx } from "@/components/ui";

function numericInput(value: string, parsed: number) {
  return value === "" || !Number.isFinite(parsed) ? 0 : parsed;
}

function NumberField({ label, field, value, step = 0.1, onChange }: {
  label: string;
  field: keyof DcfInput;
  value: number;
  step?: number;
  onChange: (field: keyof DcfInput, value: number) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(event) => onChange(field, numericInput(event.target.value, event.target.valueAsNumber))}
      />
    </label>
  );
}

function ScenarioCard({ label, result, tone, currency }: { label: string; result: DcfResult | null; tone: "bear" | "base" | "bull"; currency: string }) {
  return (
    <div className={cx("scenario-card", `scenario-${tone}`)}>
      <div><span>{label}</span><Badge tone={tone === "bull" ? "positive" : tone === "bear" ? "negative" : "accent"}>{tone.toUpperCase()}</Badge></div>
      <strong>{result ? formatPrice(result.fairValue, currency) : "—"}</strong>
      <Change value={result?.upside ?? null} />
      <small>{result ? `${formatPercent(result.terminalValuePercent, 1)} of EV from terminal value` : "Check scenario assumptions"}</small>
    </div>
  );
}

function ValuationCalculator({ details }: { details: AssetDetails }) {
  const { quote, fundamentals } = details;
  const [input, setInput] = useState<DcfInput>(() => createDefaultDcfInput(fundamentals));
  const [eps, setEps] = useState(fundamentals.eps ?? 0);
  const [targetPe, setTargetPe] = useState(fundamentals.peRatio ?? 20);
  const result = useMemo(() => calculateDcf(input, quote.price), [input, quote.price]);
  const scenarios = useMemo(() => calculateDcfScenarios(input, quote.price), [input, quote.price]);
  const relative = useMemo(() => calculateRelativeValue(eps, targetPe, quote.price), [eps, targetPe, quote.price]);
  const maximumProjection = result ? Math.max(...result.projections.map((point) => point.freeCashFlow)) : 0;
  const validation = input.baseFcf <= 0
    ? "Enter a positive normalized free cash flow to run the DCF."
    : input.sharesOutstanding <= 0
      ? "Enter a positive diluted share count."
      : input.wacc <= input.terminalGrowth
        ? "WACC must be greater than terminal growth."
        : null;

  function update(field: keyof DcfInput, value: number) {
    setInput((current) => ({ ...current, [field]: value }));
  }

  const interpretation = result?.upside === null || result?.upside === undefined
    ? "Enter valid assumptions to compare model value with the current price."
    : result.upside > 15
      ? "Model value is above the market price. Challenge the growth, margin, and discount-rate assumptions before treating this as a margin of safety."
      : result.upside < -10
        ? "The price embeds more optimism than the base case. Review the bear case and the share of value attributed to terminal cash flows."
        : "Price is near the base-case value. Small assumption changes can materially move the result, so compare all three scenarios.";

  return (
    <div className="view-stack">
      {quote.source === "demo" && <div className="data-banner banner-warning"><Info size={16} /><span>Valuation inputs are synthetic demo values. Replace them with verified filing data before making any decision.</span></div>}
      {fundamentals.freeCashFlow === null && (
        <div className="data-banner banner-info"><Info size={16} /><span>No reported cash-flow series was returned. Enter normalized assumptions below; equity DCF is generally unsuitable for ETFs and crypto assets.</span></div>
      )}
      <div className="valuation-layout">
        <Panel title="DCF assumptions" subtitle="Currency values in billions · five explicit forecast years" action={<Calculator size={18} />}>
          <div className="form-grid">
            <NumberField label={`Normalized FCF (${quote.currency}B)`} field="baseFcf" value={input.baseFcf} onChange={update} />
            <NumberField label="Diluted shares (B)" field="sharesOutstanding" value={input.sharesOutstanding} step={0.01} onChange={update} />
            <NumberField label={`Net cash (${quote.currency}B)`} field="netCash" value={input.netCash} onChange={update} />
            <NumberField label="Year 1 FCF growth (%)" field="growthRate" value={input.growthRate} step={0.5} onChange={update} />
            <NumberField label="WACC (%)" field="wacc" value={input.wacc} step={0.25} onChange={update} />
            <NumberField label="Terminal growth (%)" field="terminalGrowth" value={input.terminalGrowth} step={0.25} onChange={update} />
          </div>
          {validation && <div className="form-validation"><Info size={14} />{validation}</div>}
          <div className="assumption-note"><Info size={15} /><p>Growth fades linearly from Year 1 to terminal growth by Year 5. Cash flows are discounted at year-end. Net cash is added to enterprise value.</p></div>
        </Panel>

        <Panel title="Base-case output" subtitle={`Compared with ${formatPrice(quote.price, quote.currency)} market price`} action={<Badge tone="accent">DCF · 5Y</Badge>}>
          {result ? (
            <>
              <div className="fair-value-block"><span>Estimated fair value / share</span><strong>{formatPrice(result.fairValue, quote.currency)}</strong><Change value={result.upside} /></div>
              <div className="stats-grid stats-grid-three">
                <Metric label="Enterprise value" value={formatCompact(result.enterpriseValue * 1e9, quote.currency)} />
                <Metric label="Equity value" value={formatCompact(result.equityValue * 1e9, quote.currency)} />
                <Metric label="Terminal value / EV" value={formatPercent(result.terminalValuePercent, 1)} />
              </div>
              <div className="projection-chart">
                {result.projections.map((point) => (
                  <div className="projection-row" key={point.year}>
                    <span>Y{point.year}</span>
                    <ProgressBar value={maximumProjection > 0 ? point.freeCashFlow / maximumProjection * 100 : 0} />
                    <strong>{formatCompact(point.freeCashFlow * 1e9, quote.currency)}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : <div className="inline-empty">Complete the assumptions to calculate a fair-value range.</div>}
        </Panel>
      </div>

      <Panel title="Scenario analysis" subtitle="Bear: lower FCF/growth and higher WACC · Bull: higher FCF/growth and lower WACC">
        <div className="scenario-grid">
          <ScenarioCard label="Bear case" result={scenarios.bear} tone="bear" currency={quote.currency} />
          <ScenarioCard label="Base case" result={scenarios.base} tone="base" currency={quote.currency} />
          <ScenarioCard label="Bull case" result={scenarios.bull} tone="bull" currency={quote.currency} />
        </div>
        <div className="interpretation-box"><Scale size={17} /><p>{interpretation}</p></div>
      </Panel>

      <Panel title="Earnings multiple cross-check" subtitle="Implied value = diluted EPS × target P/E">
        <div className="relative-layout">
          <div className="form-grid">
            <label className="field"><span>Diluted EPS ({quote.currency})</span><input type="number" step="0.01" value={eps} onChange={(event) => setEps(numericInput(event.target.value, event.target.valueAsNumber))} /></label>
            <label className="field"><span>Target P / E</span><input type="number" step="0.5" value={targetPe} onChange={(event) => setTargetPe(numericInput(event.target.value, event.target.valueAsNumber))} /></label>
          </div>
          <div className="relative-result"><span>Implied value / share</span><strong>{relative ? formatPrice(relative.fairValue, quote.currency) : "—"}</strong><Change value={relative?.upside ?? null} /></div>
        </div>
        <p className="model-disclaimer">A target multiple reflects market sentiment and peer comparisons. It is not a substitute for cash-flow analysis or company-specific research.</p>
      </Panel>
    </div>
  );
}

export function ValuationView({ details, loading, quotes, selectedSymbol, onSelectSymbol }: {
  details: AssetDetails | null;
  loading: boolean;
  quotes: Quote[];
  selectedSymbol: string;
  onSelectSymbol: (symbol: string) => void;
}) {
  const options = [...new Map([...quotes, ...(details ? [details.quote] : [])].map((quote) => [quote.symbol, quote])).values()];
  return (
    <div className="view-stack">
      <header className="page-header">
        <div><span className="eyebrow">INTRINSIC VALUE WORKSPACE</span><h1>Valuation lab</h1><p>Stress-test cash flows, discount rates, and market multiples.</p></div>
        <label className="asset-select"><span>Research asset</span><select value={selectedSymbol} onChange={(event) => onSelectSymbol(event.target.value)}>{options.map((quote) => <option key={quote.symbol} value={quote.symbol}>{quote.symbol} — {quote.name}</option>)}</select></label>
      </header>
      {details ? <ValuationCalculator key={details.quote.symbol} details={details} /> : <Panel title="Loading valuation"><TableSkeleton rows={5} /></Panel>}
      {loading && details && <span className="sr-only">Refreshing valuation data</span>}
    </div>
  );
}
