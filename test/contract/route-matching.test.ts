import { describe, expect, it } from "vitest";
import { findComponents, openProject } from "./harness.js";

async function hierarchy(fixture: string, route: string) {
  const project = await openProject(fixture);
  try {
    return await project.callEnvelope("get_full_hierarchy", { route });
  } finally {
    await project.close();
  }
}

const count = (env: Awaited<ReturnType<typeof hierarchy>>, name: string) =>
  findComponents(env.tree, name).length;

describe("route matching (ticket 06)", () => {
  it("matches a root page inside a route group to '/'", async () => {
    const env = await hierarchy("group-root", "/");
    expect(count(env, "MarketingHome")).toBe(1);
    expect(env.warnings.join("|")).not.toMatch(/route not matched/);
  });

  it("does not let a root catch-all swallow a specific route under a group", async () => {
    const env = await hierarchy("routing", "/dashboard");
    expect(count(env, "DashboardPage")).toBe(1);
    expect(count(env, "CatchAllPage")).toBe(0);
    const nested = await hierarchy("routing", "/dashboard/settings");
    expect(count(nested, "SettingsPage")).toBe(1);
  });

  it("ranks static over dynamic over catch-all, optional catch-all last", async () => {
    expect(count(await hierarchy("routing", "/about"), "AboutPage")).toBe(1);
    expect(count(await hierarchy("routing", "/whatever"), "DynamicPage")).toBe(1);
    expect(count(await hierarchy("routing", "/a/b/c"), "CatchAllPage")).toBe(1);
    expect(count(await hierarchy("routing", "/docs/intro"), "DocsIntroPage")).toBe(1);
    expect(count(await hierarchy("routing", "/docs"), "DocsOptionalPage")).toBe(1);
    expect(count(await hierarchy("routing", "/docs/other/deep"), "DocsOptionalPage")).toBe(1);
  });

  it("two different pages never produce identical output", async () => {
    const a = await hierarchy("routing", "/dashboard");
    const b = await hierarchy("routing", "/a/b/c");
    expect(JSON.stringify(a.tree)).not.toBe(JSON.stringify(b.tree));
  });

  it("returns best candidate plus a warning naming the others when equally plausible", async () => {
    const env = await hierarchy("ambiguous", "/team");
    expect(count(env, "TeamA") + count(env, "TeamB")).toBe(1);
    const w = env.warnings.join("|");
    expect(w).toMatch(/ambiguous route/i);
    expect(w).toMatch(/\(a\)[\\/]team[\\/]page\.tsx/);
    expect(w).toMatch(/\(b\)[\\/]team[\\/]page\.tsx/);
  });

  it("returns the direct page plus an ambiguity warning naming a root-group page", async () => {
    const env = await hierarchy("ambiguous-root", "/");
    expect(count(env, "DirectHome")).toBe(1);
    expect(count(env, "MarketingHome")).toBe(0);
    const w = env.warnings.join("|");
    expect(w).toMatch(/ambiguous route/i);
    expect(w).toMatch(/\(marketing\)[\\/]page\.tsx/);
  });

  it("lists nearby candidate routes when a route is not matched", async () => {
    const env = await hierarchy("ambiguous", "/team/x/y");
    const w = env.warnings.join("|");
    expect(w).toMatch(/route not matched: \/team\/x\/y/);
    expect(w).toMatch(/nearest routes:.*\/team/);
  });
});
