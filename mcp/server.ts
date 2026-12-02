// Borsa Zekâ MCP sunucusu — yerel stdio girişi (Claude Code eklentisi ve Claude Desktop .mcpb).
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createBorsaServer } from "../src/lib/mcp-server";

await createBorsaServer().connect(new StdioServerTransport());
