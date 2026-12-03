import { categories, districts } from "./catalog";

/** The read-only news tools, shared by the MCP server and WebMCP. */
export const TOOLS = [
  {
    name: "search_news",
    title: "Search SJ24 news",
    description: "Search SJ24's published news stories from Assam and the Northeast by keyword. Returns headlines, summaries and links.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to search for, in English or Assamese" },
        lang: { type: "string", enum: ["en", "as"], description: "Language of the results (default en)" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "How many stories (default 10)" },
      },
      required: ["query"],
    },
  },
  {
    name: "latest_news",
    title: "Latest SJ24 news",
    description: "The newest SJ24 stories, optionally from one section (e.g. assam, politics) or one Assam district (e.g. majuli).",
    inputSchema: {
      type: "object",
      properties: {
        section: { type: "string", enum: categories.map((c) => c.slug) },
        district: { type: "string", enum: districts.map((d) => d.slug) },
        lang: { type: "string", enum: ["en", "as"] },
        limit: { type: "integer", minimum: 1, maximum: 20 },
      },
    },
  },
  {
    name: "get_story",
    title: "Read an SJ24 story",
    description: "The full text of one SJ24 story as Markdown, with its sources. Use the slug from search_news or latest_news.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "The story's slug, e.g. doloo-greenfield-airport-approved" },
        lang: { type: "string", enum: ["en", "as"] },
      },
      required: ["slug"],
    },
  },
] as const;
