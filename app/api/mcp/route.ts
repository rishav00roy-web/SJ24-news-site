import { getStories } from "@/lib/sj24/content";
import { NAME, runTool, TOOLS } from "@/lib/sj24/agents";

/**
 * A small, read-only MCP server (Streamable HTTP, stateless, JSON replies).
 * Tools: search_news, latest_news, get_story. No sign-in, nothing writable.
 */
const PROTOCOL = "2025-06-18";
const VERSION = "1.0.0";

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
  });

async function handle(msg: Rpc) {
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: msg.id ?? null, result });
  const fail = (code: number, message: string) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code, message } });
  switch (msg.method) {
    case "initialize":
      return reply({
        protocolVersion: PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "sj24-news", title: NAME, version: VERSION },
        instructions: "Read-only access to SJ24's published news from Assam and the Northeast, in English (lang=en) or Assamese (lang=as).",
      });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      if (!TOOLS.some((tool) => tool.name === name)) return fail(-32602, `Unknown tool "${name}"`);
      try {
        const text = runTool(name, (msg.params?.arguments as Record<string, unknown>) ?? {}, await getStories());
        return reply({ content: [{ type: "text", text }], isError: false });
      } catch (e) {
        return reply({ content: [{ type: "text", text: (e as Error).message }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(request: Request) {
  let body: Rpc | Rpc[];
  try {
    body = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }
  const batch = Array.isArray(body) ? body : [body];
  // Notifications (no id) get no reply.
  const replies = await Promise.all(batch.filter((m) => m.id !== undefined).map(handle));
  if (!replies.length) return new Response(null, { status: 202 });
  return json(Array.isArray(body) ? replies : replies[0]);
}

// No server-sent event stream: this server only answers requests.
export function GET() {
  return new Response("Method not allowed. POST JSON-RPC messages to this endpoint.", { status: 405, headers: { allow: "POST" } });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type, mcp-protocol-version, accept",
    },
  });
}
