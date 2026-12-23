import { renderLlmsFull } from "@/lib/public-mcp";

export function GET() {
  return new Response(renderLlmsFull(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
