import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export type ToolResponse = CallToolResult;

/**
 * Wrap an unexpected runtime error so it never escapes as an unhandled rejection (D-07).
 * Does NOT surface err.stack — only err.message — to avoid leaking internals (T-02-03).
 */
export function internalError(toolName: string, err: unknown): ToolResponse {
  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [
      {
        type: "text",
        text: `${toolName} encountered an internal error: ${message}`,
      },
    ],
    isError: true,
  };
}

/**
 * Wrap a tool handler body so unexpected exceptions are uniformly converted to
 * an internalError() response (D-07). Phase 5 wire-up edits one body per tool
 * instead of repeating the try/catch boilerplate four times.
 */
export async function withErrorBoundary(
  toolName: string,
  fn: () => Promise<ToolResponse>,
): Promise<ToolResponse> {
  try {
    return await fn();
  } catch (err) {
    return internalError(toolName, err);
  }
}
