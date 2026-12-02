import { describe, expect, it } from "vitest";
import type { TreeNode } from "../../src/ir/index.js";
import { findComponents, openProject } from "./harness.js";

type Branch = Extract<TreeNode, { kind: "branch" }>;

/** All branch nodes, depth-first. */
function branches(n: TreeNode | null, out: Branch[] = []): Branch[] {
  if (!n) return out;
  if (n.kind === "branch") {
    out.push(n);
    branches(n.thenBranch, out);
    branches(n.elseBranch, out);
  } else if (n.kind === "component" || n.kind === "element") {
    for (const c of n.children) branches(c, out);
  } else if (n.kind === "list") branches(n.item, out);
  return out;
}

async function hierarchy(fixture: string) {
  const project = await openProject(fixture);
  try {
    return await project.callEnvelope("get_full_hierarchy", { route: "/" });
  } finally {
    await project.close();
  }
}

describe("early guards keep the JSX that follows", () => {
  it("keeps the content after a leading notFound() guard, with the guard as a conditional", async () => {
    const env = await hierarchy("guard-notfound");
    const [guard] = branches(env.tree);
    expect(guard?.condition).toBe("!post");
    expect(guard?.elseBranch).not.toBeNull();
    expect(findComponents(guard?.elseBranch as TreeNode, "Hero")).toHaveLength(1);
  });

  it("keeps the content after a leading redirect guard", async () => {
    const env = await hierarchy("guard-redirect");
    expect(findComponents(env.tree, "Hero")).toHaveLength(1);
    expect(branches(env.tree)[0]?.condition).toBe("!user");
  });

  it("keeps the remaining JSX after several sequential guards", async () => {
    const env = await hierarchy("guard-multi");
    expect(findComponents(env.tree, "Hero")).toHaveLength(1);
    expect(branches(env.tree).map((b) => b.condition)).toEqual([
      "!user",
      "!user.ok",
      "user.banned",
    ]);
  });

  it("does not treat a non-exit call (`if (x) track();`) as a guard", async () => {
    const env = await hierarchy("guard-nonexit");
    expect(findComponents(env.tree, "Hero")).toHaveLength(1);
    expect(branches(env.tree)).toHaveLength(0);
  });

  it("warns when the function never reaches JSX (guard only)", async () => {
    const env = await hierarchy("guard-only");
    expect(env.warnings.join(" | ")).toMatch(/no JSX/i);
  });

  it("warns when the function has no return at all", async () => {
    const env = await hierarchy("guard-nojsx");
    expect(env.warnings.join(" | ")).toMatch(/no JSX/i);
  });
});
