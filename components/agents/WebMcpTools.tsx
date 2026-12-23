"use client";

import { useEffect } from "react";
import { executePublicTool, publicMcpTools, type PublicToolInput, type PublicToolResult } from "@/lib/public-mcp";

type WebMcpTool = (typeof publicMcpTools)[number] & {
  annotations: { readOnlyHint: true };
  execute: (input: PublicToolInput) => Promise<PublicToolResult>;
};

type ModelContext = {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => Promise<unknown>;
};

declare global {
  interface Navigator { modelContext?: ModelContext; }
  interface Document { modelContext?: ModelContext; }
}

export default function WebMcpTools() {
  useEffect(() => {
    const context = navigator.modelContext ?? document.modelContext;
    if (!context) return;
    const controller = new AbortController();
    const tools: WebMcpTool[] = publicMcpTools.map((tool) => ({
      ...tool,
      annotations: { readOnlyHint: true },
      execute: async (input) => executePublicTool(tool.name, input),
    }));
    Promise.all(tools.map((tool) => context.registerTool(tool, { signal: controller.signal }))).catch(() => undefined);
    return () => controller.abort();
  }, []);

  return null;
}
