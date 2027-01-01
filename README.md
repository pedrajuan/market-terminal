# Market Terminal

A Bloomberg-inspired research workspace for stocks, ETFs, indices, commodities, currencies, and crypto. Built with Next.js, React, and TypeScript, with no API key required for the default market-data connection.

## Features

- Cross-asset market overview with delayed quotes, day changes, volume, 52-week ranges, and 30-day sparklines
- Keyboard-accessible symbol and company search (`/` or `Cmd/Ctrl + K`)
- Persistent browser-local watchlist with up to 12 assets
- Interactive price charts with 1M, 3M, 6M, 1Y, and 5Y ranges plus a 50-day moving average
- Technical research with RSI, SMA 50/200, annualized volatility, maximum drawdown, and six-month return
- Annual revenue, net income, free cash flow, margins, returns, and leverage where reported
- Five-year DCF with editable FCF, growth, WACC, terminal growth, net cash, and diluted shares
- Bear, base, and bull valuation scenarios plus an EPS/target-P/E cross-check
- Transparent rules-based research signal with input-confidence scoring, rationales, and risk flags
- Browser-local portfolio lots with cost basis, unrealized P/L, day P/L, and concentration analysis
- Filterable/sortable market monitor and CSV export
- Responsive desktop and mobile layouts

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

To develop without external market-data access:

```bash
npm run dev:demo
```

Demo mode is always labeled **DEMO**. Its prices and fundamentals are synthetic and must not be used for investment decisions.

## Verification

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm audit --audit-level=high
```

The test suite covers technical indicators, DCF validation and scenarios, decision scoring, symbol validation, and Yahoo Finance response parsing.

## Free deployment on Vercel

1. Push this repository to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Keep the detected Next.js settings and deploy. No environment variable or API key is required for the default live-data attempt.
4. Vercel provides a free `https://<project>.vercel.app` domain; a purchased custom domain is optional.

Set `MARKET_DATA_MODE=demo` only if you intentionally want to force synthetic offline data. Leave it unset or set it to `live` for the normal Yahoo Finance integration.

The app is server-rendered and uses route handlers, so deploy it as a Next.js application rather than a static export.

## Market data

Default source: Yahoo Finance public chart, search, and fundamentals-timeseries endpoints.

- Quotes may be delayed and exchange availability varies by instrument.
- Server responses use a five-minute revalidation window and an eight-second upstream timeout.
- The market API accepts at most 20 validated symbols per request.
- If an upstream request fails, the affected asset is returned as a clearly labeled synthetic demo snapshot. Mixed responses are marked `partial`.
- ETF, index, commodity, currency, and crypto fundamentals are not invented. Equity DCF requires reported or user-entered cash flow and share-count assumptions.
- Free endpoints can change, rate-limit, or become unavailable. For production trading or redistribution, use a licensed data provider and review its terms.

## Research methodology

### DCF

The model projects five annual free cash flows. Growth fades linearly from the Year 1 assumption to terminal growth by Year 5. Cash flows are discounted at year-end using WACC. Terminal value uses the Gordon growth formula, and net cash is added to enterprise value. Currency-denominated form inputs are in billions; fair value is per share.

Bear and bull cases alter FCF, growth, WACC, and terminal growth. A high terminal-value contribution is shown explicitly because it increases model sensitivity.

### Research signal

The score normalizes available inputs across four categories:

- Valuation: 35 points
- Trend: 25 points
- Momentum: 20 points
- Quality: 20 points

Missing categories reduce data confidence instead of being treated as positive evidence. The interface shows the score, signal, confidence, model upside, rationale, and risk flags. It is an educational screening model, not a personalized recommendation or a guarantee of returns.

### Portfolio

Watchlist and portfolio data stay in browser `localStorage`; there is no account, database, or brokerage connection. The free workspace supports 12 watchlist assets and 6 portfolio lots. Consolidated totals currently include priced USD positions only. Non-USD lots remain visible per position and are explicitly excluded from USD totals until FX conversion is added.

## Project structure

- `app/api` — validated market, asset, and search route handlers
- `components` — terminal shell, charts, research views, valuation, and portfolio
- `lib/market-data.ts` — upstream integration, caching, timeouts, and fallback behavior
- `lib/yahoo-parser.ts` — normalized external-response parsing
- `lib/analytics.ts` — technical indicators
- `lib/valuation.ts` — DCF and relative valuation
- `lib/decision.ts` — transparent research scoring
- `tests` — unit and parser coverage

## Risk and compliance

Market data may be delayed, incomplete, or incorrect. Fundamentals should be verified against original company filings. Nothing in this application constitutes investment, legal, or tax advice. Do not use demo data or model output as the sole basis for a trade.
