import { NextResponse } from "next/server";
import { executePublicTool, MCP_INSTRUCTIONS, MCP_PROTOCOL_VERSION, MCP_SERVER_NAME, MCP_SERVER_VERSION, publicMcpTools } from "@/lib/public-mcp";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, MCP-Protocol-Version" };
const json = (id: string | number | null, result: unknown) => ({ jsonrpc: "2.0", id, result });
const rpcError = (id: string | number | null, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
const isValidId = (id: unknown): id is string | number | null => id === null || typeof id === "string" || (typeof id === "number" && Number.isFinite(id));

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

export async function GET() {
  return NextResponse.json({ name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION, capabilities: { tools: { listChanged: false } } }, { headers: cors });
}

export async function POST(request: Request) {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > 32_768) return NextResponse.json(rpcError(null, -32600, "Request body exceeds 32768 bytes"), { status: 413, headers: cors });
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > 32_768) return NextResponse.json(rpcError(null, -32600, "Request body exceeds 32768 bytes"), { status: 413, headers: cors });
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(rpcError(null, -32700, "Parse error"), { status: 400, headers: cors });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json(rpcError(null, -32600, "Invalid Request"), { status: 400, headers: cors });
  const message = body as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
  const id = isValidId(message.id) ? message.id : null;
  if (message.jsonrpc !== "2.0" || typeof message.method !== "string" || ("id" in message && !isValidId(message.id))) {
    return NextResponse.json(rpcError(id, -32600, "Invalid Request"), { status: 400, headers: cors });
  }

  if (message.method === "notifications/initialized" && !("id" in message)) return new NextResponse(null, { status: 202, headers: cors });
  if (message.method === "initialize") {
    return NextResponse.json(json(id, { protocolVersion: MCP_PROTOCOL_VERSION, capabilities: { tools: { listChanged: false } }, serverInfo: { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION }, instructions: MCP_INSTRUCTIONS }), { headers: { ...cors, "MCP-Protocol-Version": MCP_PROTOCOL_VERSION } });
  }
  if (message.method === "ping") return NextResponse.json(json(id, {}), { headers: { ...cors, "MCP-Protocol-Version": MCP_PROTOCOL_VERSION } });
  if (message.method === "tools/list") return NextResponse.json(json(id, { tools: publicMcpTools }), { headers: { ...cors, "MCP-Protocol-Version": MCP_PROTOCOL_VERSION } });
  if (message.method === "tools/call") {
    const params = message.params;
    if (!params || typeof params !== "object" || Array.isArray(params)) return NextResponse.json(rpcError(id, -32602, "Invalid params"), { headers: cors });
    const call = params as { name?: unknown; arguments?: unknown };
    if (typeof call.name !== "string" || !publicMcpTools.some((tool) => tool.name === call.name) || (call.arguments !== undefined && (!call.arguments || typeof call.arguments !== "object" || Array.isArray(call.arguments)))) {
      return NextResponse.json(rpcError(id, -32602, "Invalid tool name or arguments"), { headers: cors });
    }
    const result = executePublicTool(call.name, (call.arguments ?? {}) as Record<string, unknown>);
    return NextResponse.json(json(id, result), { headers: { ...cors, "MCP-Protocol-Version": MCP_PROTOCOL_VERSION } });
  }
  if (!("id" in message)) return new NextResponse(null, { status: 202, headers: cors });
  return NextResponse.json(rpcError(id, -32601, `Method not found: ${message.method}`), { headers: cors });
}
