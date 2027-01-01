"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, Minus } from "lucide-react";
import { buildResearchDecision } from "@/lib/decision";
import { formatPercent } from "@/lib/format";
import { calculateDcf, createDefaultDcfInput } from "@/lib/valuation";
import type { AssetDetails } from "@/lib/types";
import { Badge, Metric, Panel, ProgressBar, ScoreGauge, SignalBadge, cx } from "@/components/ui";

const signalCopy = {
  BUY: "Buy research zone",
  ACCUMULATE: "Accumulation candidate",
  HOLD: "Wait for confirmation",
  TRIM: "Trim research zone",
  SELL: "Sell research zone",
};

export function DecisionPanel({ details, onOpenValuation }: { details: AssetDetails; onOpenValuation: () => void }) {
  const { quote, fundamentals, history } = details;
  const defaultValuation = calculateDcf(createDefaultDcfInput(fundamentals), quote.price);
  const decision = buildResearchDecision(
    quote,
    history.map((point) => point.close),
    fundamentals,
    defaultValuation?.fairValue ?? null,
  );
  const versusSma200 = decision.technicals.sma200 !== null ? (quote.price / decision.technicals.sma200 - 1) * 100 : null;

  return (
    <Panel
      title="Research signal"
      subtitle="Rules-based model · educational only"
      action={<SignalBadge signal={decision.signal} />}
      className="decision-panel"
    >
      <div className="decision-overview">
        <ScoreGauge score={decision.score} signal={decision.signal} />
        <div className="decision-summary">
          <strong>{signalCopy[decision.signal]}</strong>
          <span>{decision.confidence} data confidence</span>
          <ProgressBar value={decision.confidenceScore} tone={decision.confidence === "Low" ? "negative" : "positive"} />
          <small>{decision.confidenceScore}% of model inputs available</small>
        </div>
      </div>
      <div className="decision-metrics">
        <Metric label="RSI (14)" value={decision.technicals.rsi?.toFixed(1) ?? "—"} />
        <Metric label="Vs 200D" value={formatPercent(versusSma200, 1, true)} />
        <Metric label="Model upside" value={formatPercent(decision.upside, 1, true)} />
        <Metric label="Volatility" value={formatPercent(decision.technicals.volatility, 1)} />
      </div>
      <div className="rationale-list">
        {decision.rationales.length === 0 && <p className="muted">Not enough data to generate a research rationale.</p>}
        {decision.rationales.map((rationale) => {
          const Icon = rationale.tone === "positive" ? CheckCircle2 : rationale.tone === "negative" ? AlertTriangle : Minus;
          return (
            <div className="rationale" key={rationale.title}>
              <Icon size={16} className={cx(`text-${rationale.tone}`)} />
              <div><strong>{rationale.title}</strong><p>{rationale.detail}</p></div>
            </div>
          );
        })}
      </div>
      {decision.risks.length > 0 && (
        <div className="risk-box">
          <strong><AlertTriangle size={14} /> Risk flags</strong>
          <ul>{decision.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
        </div>
      )}
      <button className="button button-secondary button-full" onClick={onOpenValuation}>
        Test valuation assumptions <ArrowRight size={15} />
      </button>
      <p className="model-disclaimer">Model output is not personalized investment advice. Validate data, assumptions, taxes, and your own risk tolerance.</p>
      {quote.source === "demo" && <Badge tone="warning">DEMO OUTPUT — DO NOT TRADE</Badge>}
    </Panel>
  );
}
