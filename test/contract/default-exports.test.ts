import { describe, expect, it } from "vitest";
import { findComponents, openProject } from "./harness.js";

async function component(fixture: string, name: string) {
  const project = await openProject(fixture);
  try {
    const env = await project.callEnvelope("get_full_hierarchy", { route: "/" });
    return { env, nodes: findComponents(env.tree, name) };
  } finally {
    await project.close();
  }
}

describe("default exports and declaration lines", () => {
  it("resolves an inline default export to its file and declaration line", async () => {
    const { nodes, env } = await component("default-inline", "Card");
    expect(nodes[0]?.file).toMatch(/components\/card\.tsx$/);
    expect(nodes[0]?.line).toBe(3);
    expect(env.warnings.join(" | ")).not.toMatch(/unresolved/);
  });

  it("resolves a default export that references a local declaration", async () => {
    const { nodes } = await component("default-ref", "Widget");
    expect(nodes[0]?.file).toMatch(/components\/widget\.tsx$/);
    expect(nodes[0]?.line).toBe(3);
  });

  it("resolves an anonymous inline default export to its export line", async () => {
    const { nodes, env } = await component("default-ref", "Anon");
    expect(nodes[0]?.file).toMatch(/components\/anon\.tsx$/);
    expect(nodes[0]?.line).toBe(3);
    expect(env.warnings.join(" | ")).not.toMatch(/unresolved/);
  });

  it("reports each component of an export list at its own declaration line", async () => {
    const { nodes: alpha } = await component("export-list", "Alpha");
    const { nodes: beta } = await component("export-list", "Renamed");
    expect(alpha[0]?.file).toMatch(/components\/pair\.tsx$/);
    expect(alpha[0]?.line).toBe(3);
    expect(beta[0]?.line).toBe(7);
  });

  it("reports a locally declared component at its declaration, not its call site", async () => {
    const { nodes } = await component("local-decl", "Hero");
    expect(nodes.length).toBe(2);
    for (const n of nodes) expect(n.line).toBe(10);
  });

  it("warns, naming the import, when an import cannot be resolved", async () => {
    const { env, nodes } = await component("unresolved-import", "Ghost");
    expect(nodes).toHaveLength(1);
    expect(env.warnings.join(" | ")).toMatch(/unresolved.*Ghost.*\.\.\/components\/ghost/);
  });
});
