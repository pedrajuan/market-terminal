"use client";

import { useId, useMemo, useState, type MouseEvent } from "react";
import { movingAverageSeries } from "@/lib/analytics";
import { clamp, formatDate, formatPrice } from "@/lib/format";
import type { PricePoint } from "@/lib/types";

const WIDTH = 860;
const HEIGHT = 300;
const MARGIN = { top: 20, right: 22, bottom: 38, left: 76 };

export function PriceChart({ history, currency }: { history: PricePoint[]; currency: string }) {
  const gradientId = useId().replace(/:/g, "");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const closes = useMemo(() => history.map((point) => point.close), [history]);
  const average = useMemo(() => movingAverageSeries(closes, 50), [closes]);

  if (history.length < 2) {
    return <div className="chart-empty">Not enough price history for this range.</div>;
  }

  const innerWidth = WIDTH - MARGIN.left - MARGIN.right;
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const minimumValue = Math.min(...closes);
  const maximumValue = Math.max(...closes);
  const padding = (maximumValue - minimumValue || maximumValue * 0.02 || 1) * 0.1;
  const minimum = minimumValue - padding;
  const maximum = maximumValue + padding;
  const x = (index: number) => MARGIN.left + index / (history.length - 1) * innerWidth;
  const y = (value: number) => MARGIN.top + (maximum - value) / (maximum - minimum) * innerHeight;
  const linePath = history.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)},${y(point.close).toFixed(2)}`).join(" ");
  const areaPath = `${linePath} L${x(history.length - 1).toFixed(2)},${(HEIGHT - MARGIN.bottom).toFixed(2)} L${MARGIN.left},${(HEIGHT - MARGIN.bottom).toFixed(2)} Z`;
  const averagePath = average.flatMap((value, index) => value === null ? [] : [`${index === 49 ? "M" : "L"}${x(index).toFixed(2)},${y(value).toFixed(2)}`]).join(" ");
  const hovered = hoverIndex === null ? null : history[hoverIndex];
  const xLabels = [0, Math.floor((history.length - 1) / 3), Math.floor((history.length - 1) * 2 / 3), history.length - 1];
  const yLabels = Array.from({ length: 4 }, (_, index) => minimum + (maximum - minimum) * index / 3).reverse();

  function handleMove(event: MouseEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const svgX = (event.clientX - bounds.left) / bounds.width * WIDTH;
    const index = Math.round((svgX - MARGIN.left) / innerWidth * (history.length - 1));
    setHoverIndex(clamp(index, 0, history.length - 1));
  }

  return (
    <div className="price-chart">
      <div className="chart-legend">
        <span><i className="legend-line legend-price" />Price</span>
        {average.some((value) => value !== null) && <span><i className="legend-line legend-average" />50-day average</span>}
        <span className="chart-currency">{currency}</span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Price chart with ${history.length} closing prices from ${formatDate(history[0].timestamp)} to ${formatDate(history[history.length - 1].timestamp)}`}
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {yLabels.map((value, index) => (
          <g key={index}>
            <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(value)} y2={y(value)} stroke="var(--chart-grid)" strokeDasharray="3 5" />
            <text x={MARGIN.left - 10} y={y(value) + 4} textAnchor="end" className="chart-axis-label">{formatPrice(value, currency, false)}</text>
          </g>
        ))}
        {xLabels.map((index, labelIndex) => (
          <text
            key={index}
            x={x(index)}
            y={HEIGHT - 10}
            textAnchor={labelIndex === 0 ? "start" : labelIndex === xLabels.length - 1 ? "end" : "middle"}
            className="chart-axis-label"
          >
            {formatDate(history[index].timestamp, false)}
          </text>
        ))}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        {averagePath && <path d={averagePath} fill="none" stroke="var(--amber)" strokeWidth="1.4" strokeOpacity="0.8" />}
        <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {hoverIndex !== null && hovered && (
          <g pointerEvents="none">
            <line x1={x(hoverIndex)} x2={x(hoverIndex)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} stroke="var(--muted)" strokeDasharray="3 4" />
            <circle cx={x(hoverIndex)} cy={y(hovered.close)} r="5" fill="var(--accent)" stroke="var(--panel)" strokeWidth="3" />
          </g>
        )}
      </svg>
      {hoverIndex !== null && hovered && (
        <div className="chart-tooltip" style={{ left: `${clamp(x(hoverIndex) / WIDTH * 100, 12, 88)}%` }}>
          <span>{formatDate(hovered.timestamp)}</span>
          <strong>{formatPrice(hovered.close, currency)}</strong>
          {average[hoverIndex] !== null && <small>50-day {formatPrice(average[hoverIndex], currency)}</small>}
        </div>
      )}
    </div>
  );
}
