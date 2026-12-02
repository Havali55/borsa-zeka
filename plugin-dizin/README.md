# Borsa Zekâ (directory edition) — Borsa Istanbul (BIST) analyst for Claude

Turns Claude into a Borsa Istanbul analyst: delayed live quotes, 16 technical indicators, a composite technical score, a market screener, strategy backtests, stock comparison and Turkish news, plus four specialist subagents (technical, fundamental, news, risk) and `/borsa:*` commands. The main command, `/borsa:komite`, runs all four subagents in parallel as an "investment committee". Output is in Turkish. **This is not investment advice.**

Full documentation and source: https://github.com/Havali55/borsa-zeka

## Commands

`/borsa:brifing` market briefing · `/borsa:hisse THYAO` single-stock analysis · `/borsa:komite THYAO` multi-agent committee · `/borsa:tara` screener · `/borsa:strateji` backtest · `/borsa:karsilastir` comparison

## What it runs, sends and fetches

- **No local code.** This edition contains only Markdown (agents, commands, output style) and connects to the project's remote MCP server at `https://borsa-zeka.vercel.app/api/mcp` (open source: `src/app/api/mcp/route.ts` in the repository).
- **Sent to the server:** only the tool arguments Claude passes (ticker symbols, search terms, parameters). The server is stateless and stores no user data; it fetches market data from Yahoo Finance and headlines from Google News RSS.
- A separate full edition of this plugin, which also keeps a saved portfolio, watchlist and investor profile on your own computer, is described in the project's GitHub repository. This directory edition does not install or start it.

## License

MIT. See [LICENSE](LICENSE).
