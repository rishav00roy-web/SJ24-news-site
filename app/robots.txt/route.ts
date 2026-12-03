import { SITE } from "@/lib/sj24/agents";

// Crawl policy and how SJ24's content may be used (Content Signals:
// https://contentsignals.org). search: show in search results; ai-input:
// use to answer a question with a link back; ai-train: train models.
const body = `# SATYAMEV JAYATE 24 (sj24.in)
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /
Disallow: /newsroom
Disallow: /members
Disallow: /profile
Disallow: /reset-password
Disallow: /login
Disallow: /auth
Disallow: /newsletter/
Disallow: /api/
Allow: /api/mcp

Sitemap: ${SITE}/sitemap.xml
`;

export function GET() {
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
