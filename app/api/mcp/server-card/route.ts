import { NAME, SITE, SUMMARY, TOOLS } from "@/lib/sj24/agents";

/** MCP Server Card (SEP-1649), served at /.well-known/mcp/server-card.json. */
export function GET() {
  return Response.json(
    {
      $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      version: "1.0",
      protocolVersion: "2025-06-18",
      serverInfo: { name: "sj24-news", title: NAME, version: "1.0.0" },
      description: SUMMARY,
      websiteUrl: SITE,
      iconUrl: `${SITE}/sj24-icon.png`,
      transport: { type: "streamable-http", endpoint: `${SITE}/api/mcp` },
      capabilities: { tools: { listChanged: false } },
      authentication: { required: false },
      tools: TOOLS.map(({ name, title, description }) => ({ name, title, description })),
    },
    { headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=3600" } },
  );
}
