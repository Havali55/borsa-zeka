// Uzak MCP uç noktası (Streamable HTTP, durumsuz) — claude.ai bağlayıcısı ve uzak istemciler için.
// Kullanıcı verisi tutulmaz: kalıcı portföy/izleme/profil araçları yalnızca yerel sunucuda vardır.
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createBorsaServer } from "@/lib/mcp-server";

export const maxDuration = 60;

async function handle(req: Request): Promise<Response> {
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  const server = createBorsaServer({ remote: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    // JSON yanıt modunda yanıt gövdesi hazır olduğunda istek biter; bağlantıyı bırak.
    void server.close();
  }
}

export { handle as GET, handle as POST, handle as DELETE };
