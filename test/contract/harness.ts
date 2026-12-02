import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { type Envelope, EnvelopeSchema, type TreeNode } from "../../src/ir/index.js";
import { createServer } from "../../src/mcp/server.js";

/** Root of the contract fixtures: test/fixtures/contract/<name>. */
const CONTRACT_FIXTURES = path.resolve("test/fixtures/contract");

export interface ContractProject {
  /** Absolute path of the fixture project. */
  root: string;
  /** Raw tool call. `projectRoot` is injected unless supplied. */
  callRaw(
    tool: string,
    args?: Record<string, unknown>,
  ): Promise<{ isError: boolean; text: string }>;
  /** Tool call (format forced to "json") parsed with EnvelopeSchema. Throws on tool error or schema mismatch. */
  callEnvelope(tool: string, args?: Record<string, unknown>): Promise<Envelope>;
  /** Tool call returning markdown text. Throws on tool error. */
  callMarkdown(tool: string, args?: Record<string, unknown>): Promise<string>;
  close(): Promise<void>;
}

/**
 * Open the real MCP server in-process (in-memory transport + MCP client) against
 * test/fixtures/contract/<fixtureName>, or an absolute path. Always `close()` it.
 */
export async function openProject(fixtureName: string): Promise<ContractProject> {
  const root = path.isAbsolute(fixtureName)
    ? fixtureName
    : path.join(CONTRACT_FIXTURES, fixtureName);
  const server = createServer();
  const [serverTransport, clientTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "contract-test-client", version: "0.0.0" });
  await client.connect(clientTransport);

  const callRaw: ContractProject["callRaw"] = async (tool, args = {}) => {
    const result = (await client.callTool({
      name: tool,
      arguments: { projectRoot: root, ...args },
    })) as { isError?: boolean; content: Array<{ type: string; text?: string }> };
    const first = result.content[0];
    if (!first || first.type !== "text" || typeof first.text !== "string") {
      throw new Error(`${tool}: expected text content in first entry`);
    }
    return { isError: Boolean(result.isError), text: first.text };
  };

  return {
    root,
    callRaw,
    async callEnvelope(tool, args = {}) {
      const { isError, text } = await callRaw(tool, { ...args, format: "json" });
      if (isError) throw new Error(`${tool} returned an error: ${text}`);
      return EnvelopeSchema.parse(JSON.parse(text));
    },
    async callMarkdown(tool, args = {}) {
      const { isError, text } = await callRaw(tool, { ...args, format: "markdown" });
      if (isError) throw new Error(`${tool} returned an error: ${text}`);
      return text;
    },
    async close() {
      await client.close();
    },
  };
}

/** All component nodes with the given name, depth-first (including inside branches/lists). */
export function findComponents(
  tree: TreeNode,
  name: string,
): Extract<TreeNode, { kind: "component" }>[] {
  const out: Extract<TreeNode, { kind: "component" }>[] = [];
  const visit = (n: TreeNode | null): void => {
    if (!n) return;
    if (n.kind === "component" && n.name === name) out.push(n);
    if (n.kind === "component" || n.kind === "element") n.children.forEach(visit);
    else if (n.kind === "branch") {
      visit(n.thenBranch);
      visit(n.elseBranch);
    } else if (n.kind === "list") visit(n.item);
  };
  visit(tree);
  return out;
}
