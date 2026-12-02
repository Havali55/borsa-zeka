# Privacy Policy — Borsa Zekâ

_Last updated: 2026-12-02_

Borsa Zekâ is an open-source project (MIT). This policy covers the Claude Code plugin, the Claude Desktop package, and the remote MCP server at `https://borsa-zeka.vercel.app/api/mcp`.

## What we collect

**Nothing about you.** There are no accounts, no API keys, no cookies, no analytics and no telemetry.

## Remote MCP server

- The server receives only the tool arguments Claude sends: ticker symbols (e.g. `THYAO`), search terms for news, and analysis parameters (periods, strategy settings, optionally positions you ask Claude to analyse).
- It is stateless: requests are processed in memory and nothing is written to a database or file. Portfolio, watchlist and investor-profile tools do not exist on the remote server.
- To answer, it sends ticker symbols and search terms to Yahoo Finance (market data) and Google News RSS (headlines). No other data is forwarded.
- The server is hosted on Vercel, which may keep standard, short-lived request logs (such as IP address, time and URL) as part of operating its platform; see [Vercel's privacy policy](https://vercel.com/legal/privacy-policy). The project does not read these logs for any purpose other than troubleshooting.

## Local plugin and desktop package

The full edition runs entirely on your computer. Your portfolio, watchlist, investor profile and a short-lived market cache are stored only in `~/.borsa-zeka/` (or `BORSA_DATA_DIR`). Only ticker symbols and search terms leave your machine, to Yahoo Finance and Google News RSS.

## Not investment advice

Outputs are informational and are not investment advice. The project never places orders.

## Contact

Open an issue: https://github.com/Havali55/borsa-zeka/issues
