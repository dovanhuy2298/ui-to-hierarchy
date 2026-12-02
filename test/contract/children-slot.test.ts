import { describe, expect, it } from "vitest";
import type { TreeNode } from "../../src/ir/index.js";
import { findComponents, openProject } from "./harness.js";

/** Labels (component name / element tag / node kind) from root down to the first component named `name`. */
function pathTo(tree: TreeNode, name: string): string[] | undefined {
  const label = (n: TreeNode): string =>
    n.kind === "component" ? n.name : n.kind === "element" ? n.tag : n.kind;
  const visit = (n: TreeNode | null, trail: string[]): string[] | undefined => {
    if (!n) return undefined;
    const here = [...trail, label(n)];
    if (n.kind === "component" && n.name === name) return here;
    const kids: (TreeNode | null)[] =
      n.kind === "component" || n.kind === "element" || n.kind === "fragment"
        ? n.children
        : n.kind === "branch"
          ? [n.thenBranch, n.elseBranch]
          : n.kind === "list"
            ? [n.item]
            : [];
    for (const k of kids) {
      const r = visit(k, here);
      if (r) return r;
    }
    return undefined;
  };
  return visit(tree, []);
}

const norm = (md: string, root: string) => md.split(root.replaceAll("\\", "/")).join("<root>");

async function route(r: string) {
  const project = await openProject("children-slot");
  try {
    return {
      env: await project.callEnvelope("get_full_hierarchy", { route: r }),
      md: norm(await project.callMarkdown("get_full_hierarchy", { route: r }), project.root),
    };
  } finally {
    await project.close();
  }
}

describe("layout children slot (by syntax)", () => {
  it("puts the page under main, not under nav/aside that precede it", async () => {
    const { env, md } = await route("/marketing");
    const p = pathTo(env.tree, "MarketingPage");
    expect(p).toBeDefined();
    expect(p?.slice(-2, -1)).toEqual(["main"]);
    expect(p).not.toContain("nav");
    expect(p).not.toContain("aside");
    await expect(md).toMatchFileSnapshot("./__snapshots__/children-slot-marketing.md");
  });

  it("puts the page in the article after a sibling component and heading", async () => {
    const { env, md } = await route("/docs");
    const p = pathTo(env.tree, "DocsPage");
    expect(p?.slice(-2, -1)).toEqual(["article"]);
    expect(p).not.toContain("Sidebar");
    await expect(md).toMatchFileSnapshot("./__snapshots__/children-slot-docs.md");
  });

  it("keeps children passed through a wrapper component under that wrapper", async () => {
    const { env } = await route("/wrapped");
    const p = pathTo(env.tree, "WrappedPage");
    expect(p?.slice(-2, -1)).toEqual(["Providers"]);
  });

  it("keeps children inside a conditional within its branch", async () => {
    const { env } = await route("/cond");
    const p = pathTo(env.tree, "CondPage");
    expect(p).toContain("branch");
    expect(p?.slice(-2, -1)).toEqual(["main"]);
  });

  it("ignores `x.children` that is not the layout's own prop", async () => {
    const project = await openProject("slot-member");
    try {
      const env = await project.callEnvelope("get_full_hierarchy", { route: "/" });
      const nav = JSON.stringify(env.tree).split('"tag":"nav"')[1]?.split('"tag":"main"')[0] ?? "";
      expect(nav).not.toContain("Home");
      expect(nav).not.toContain('"kind":"slot"');
    } finally {
      await project.close();
    }
  });

  it("warns and does not attach the page when the layout never renders children", async () => {
    const { env } = await route("/noslot");
    expect(findComponents(env.tree, "NoSlotPage")).toHaveLength(0);
    expect(env.warnings.join(" | ")).toMatch(/noslot[\\/]layout\.tsx never renders 'children'/);
  });
});
