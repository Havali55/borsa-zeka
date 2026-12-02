# Borsa Zekâ — Claude Code plugin for Borsa Istanbul (BIST)

Turns Claude Code into a Borsa Istanbul analyst. It adds an MCP server with 15 tools: delayed live quotes, 16 technical indicators, a composite technical score, a market screener, strategy backtests, stock comparison, Turkish news, and a saved portfolio, watchlist and investor profile. It also adds four specialist subagents (technical, fundamental, news, risk) and `/borsa:*` commands. The main command, `/borsa:komite`, runs all four subagents in parallel as an "investment committee". Output is in Turkish. **This is not investment advice.**

Full documentation: https://github.com/Havali55/borsa-zeka

## Install

```
/plugin install borsa --marketplace Havali55/borsa-zeka
```

On older Claude Code versions: `/plugin marketplace add Havali55/borsa-zeka` then `/plugin install borsa@borsa-zeka`.

## Commands

`/borsa:brifing` market briefing · `/borsa:hisse THYAO` single-stock analysis · `/borsa:komite THYAO` multi-agent committee · `/borsa:tara` screener · `/borsa:portfoy` portfolio · `/borsa:strateji` backtest · `/borsa:karsilastir` comparison · `/borsa:profil` investor profile · `/borsa:durum-satiri` optional status line

## What it runs, sends and fetches

- **MCP server** (`server/server.mjs`, started with `node`). It is an esbuild bundle of the open source code in this repository: `mcp/server.ts` and `src/lib/`. To rebuild it, run `npm ci && npm run mcp:build` from the repository root.
- **SessionStart hook** (`scripts/session-start.mjs`). At session start it adds one short context line with the date, whether the market is open, and BIST100, USD/TRY, EUR/TRY and gold prices.
- **Optional status line** (`scripts/statusline.mjs`). It is installed only if you run `/borsa:durum-satiri`.
- **Network:** read-only `GET` requests to Yahoo Finance (`query1/query2.finance.yahoo.com`, `fc.yahoo.com`) for market data and to Google News RSS (`news.google.com`) for headlines. Only ticker symbols and search terms are sent. Nothing else is sent anywhere. There is no telemetry, and no API key is needed.
- **Local data:** your portfolio, watchlist, profile and a short-lived market cache are stored only on your machine in `~/.borsa-zeka/` (override with `BORSA_DATA_DIR`). The plugin never places orders.

## License

MIT. See [LICENSE](https://github.com/Havali55/borsa-zeka/blob/main/LICENSE).
