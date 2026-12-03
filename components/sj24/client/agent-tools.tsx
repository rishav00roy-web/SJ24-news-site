"use client";

import { useEffect } from "react";
import { TOOLS } from "@/lib/sj24/tools";

/**
 * WebMCP: offers SJ24's read-only news tools to agents running in the
 * reader's browser (navigator.modelContext). Each tool calls the site's MCP
 * server, so both give the same answers. Does nothing in other browsers.
 */
type ModelContext = {
  registerTool: (tool: {
    name: string;
    description: string;
    inputSchema: object;
    annotations?: { readOnlyHint?: boolean };
    execute: (input: Record<string, unknown>) => Promise<{ content: { type: "text"; text: string }[] }>;
  }) => unknown;
};

export function AgentTools() {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc?.registerTool) return;
    for (const tool of TOOLS) {
      try {
        mc.registerTool({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema,
          annotations: { readOnlyHint: true },
          async execute(input) {
            const res = await fetch("/api/mcp", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool.name, arguments: input } }),
            });
            const data = await res.json();
            return data.result ?? { content: [{ type: "text", text: data.error?.message ?? "Something went wrong." }] };
          },
        });
      } catch {
        // Already registered (e.g. after a client-side page change).
      }
    }
  }, []);
  return null;
}
