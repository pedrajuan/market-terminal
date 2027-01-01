import type { CSSProperties, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { changeTone, formatPercent, formatPrice } from "@/lib/format";
import { rangePosition } from "@/lib/analytics";
import type { DataSource } from "@/lib/types";
import type { ResearchSignal } from "@/lib/decision";

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function Badge({ children, tone = "neutral", className }: {
  children: ReactNode;
  tone?: "positive" | "negative" | "neutral" | "accent" | "warning";
  className?: string;
}) {
  return <span className={cx("badge", `badge-${tone}`, className)}>{children}</span>;
}

export function Change({ value, className }: { value: number | null; className?: string }) {
  const tone = changeTone(value);
  const Icon = tone === "positive" ? ArrowUpRight : tone === "negative" ? ArrowDownRight : Minus;
  return (
    <span className={cx("change", `text-${tone}`, className)}>
      <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
      {formatPercent(value, 2, true)}
    </span>
  );
}

export function SourceBadge({ source }: { source: DataSource }) {
  return <Badge tone={source === "live" ? "accent" : "warning"}>{source === "live" ? "DELAYED" : "DEMO"}</Badge>;
}

export function SignalBadge({ signal }: { signal: ResearchSignal }) {
  const tone = signal === "BUY" || signal === "ACCUMULATE"
    ? "positive"
    : signal === "SELL" || signal === "TRIM"
      ? "negative"
      : "neutral";
  return <Badge tone={tone}>{signal}</Badge>;
}

export function Panel({ title, subtitle, action, children, className }: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("panel", className)}>
      {(title || action) && (
        <header className="panel-header">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action && <div className="panel-action">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Sparkline({ values, width = 112, height = 34 }: {
  values: number[];
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return <span className="muted">—</span>;
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const spread = maximum - minimum || 1;
  const points = values.map((value, index) => ({
    x: index / (values.length - 1) * width,
    y: height - 3 - (value - minimum) / spread * (height - 6),
  }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" ");
  const positive = values[values.length - 1] >= values[0];
  return (
    <svg className="sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={path} fill="none" stroke={positive ? "var(--green)" : "var(--red)"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RangeBar({ price, low, high, currency }: {
  price: number;
  low: number | null;
  high: number | null;
  currency: string;
}) {
  const position = rangePosition(price, low, high);
  if (position === null) return <span className="muted">—</span>;
  return (
    <div className="range-bar" title={`${formatPrice(low, currency)} – ${formatPrice(high, currency)}`}>
      <div className="range-track"><span style={{ left: `${position}%` }} /></div>
      <div className="range-labels"><span>{formatPrice(low, currency, false)}</span><span>{formatPrice(high, currency, false)}</span></div>
    </div>
  );
}

export function ScoreGauge({ score, signal }: { score: number | null; signal: ResearchSignal }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const normalized = score ?? 0;
  const color = signal === "BUY" || signal === "ACCUMULATE"
    ? "var(--green)"
    : signal === "SELL" || signal === "TRIM"
      ? "var(--red)"
      : "var(--amber)";
  return (
    <div className="score-gauge" role="img" aria-label={score === null ? "Research score unavailable" : `Research score ${score} out of 100, ${signal}`}>
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="var(--border)" strokeWidth="9" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - normalized / 100)}
          transform="rotate(-90 64 64)"
        />
      </svg>
      <div className="score-gauge-label"><strong>{score ?? "—"}</strong><span>/ 100</span></div>
    </div>
  );
}

export function Metric({ label, value, detail }: { label: string; value: ReactNode; detail?: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="table-skeleton" aria-label="Loading market data">
      {Array.from({ length: rows }, (_, index) => (
        <div className="skeleton-row" key={index}><span /><span /><span /><span /></div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}

export function ProgressBar({ value, tone = "accent" }: { value: number; tone?: "accent" | "positive" | "negative" }) {
  const style = { "--progress": `${Math.max(0, Math.min(100, value))}%` } as CSSProperties;
  return <div className={cx("progress-bar", `progress-${tone}`)} style={style}><span /></div>;
}
