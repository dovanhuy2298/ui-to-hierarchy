import { describe, expect, it } from "vitest";
import { findComponents, openProject } from "./harness.js";

async function component(name: string) {
  const project = await openProject("wrapped");
  try {
    const env = await project.callEnvelope("get_full_hierarchy", { route: "/" });
    return { env, nodes: findComponents(env.tree, name) };
  } finally {
    await project.close();
  }
}

describe("wrapped and lazy components", () => {
  it("finds a forwardRef component exported later at its declaration line", async () => {
    const { nodes } = await component("FancyInput");
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.file).toMatch(/components\/fancy-input\.tsx$/);
    expect(nodes[0]?.line).toBe(3);
  });

  it("finds a memo component at its declaration line", async () => {
    const { nodes } = await component("MemoBadge");
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.file).toMatch(/components\/memo-badge\.tsx$/);
    expect(nodes[0]?.line).toBe(3);
  });

  it("points a lazy component at the file it loads, not the usage line", async () => {
    const { nodes } = await component("Chart");
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.file).toMatch(/components\/heavy-chart\.tsx$/);
    expect(nodes[0]?.line).toBe(1);
  });

  it("warns, never silently drops, a component behind an unrecognised wrapper", async () => {
    const { env, nodes } = await component("Tracked");
    expect(nodes).toHaveLength(1);
    expect(env.warnings.join(" | ")).toMatch(/Tracked.*wrapper|wrapper.*Tracked/i);
  });
});
