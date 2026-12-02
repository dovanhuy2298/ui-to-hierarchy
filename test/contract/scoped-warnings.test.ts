import { describe, expect, it } from "vitest";
import path from "node:path";
import { NextJsAdapter } from "../../src/adapters/next/NextJsAdapter.js";
import { Analyzer } from "../../src/core/Analyzer.js";
import { openProject } from "./harness.js";

describe("get_full_hierarchy on a reused Analyzer", () => {
  it("returns only the requested route's warnings after another route was built", async () => {
    const analyzer = new Analyzer({
      root: path.resolve("test/fixtures/contract/scoped-warnings"),
      adapter: NextJsAdapter,
    });
    const broken = await analyzer.getFullHierarchy({ route: "/broken" });
    expect(broken.warnings.join("|")).toMatch(/ghost/i);
    const clean = await analyzer.getFullHierarchy({ route: "/clean" });
    expect(clean.warnings.join("|")).not.toMatch(/ghost|missing/i);
  });
});

describe("scoped warnings (ticket 08)", () => {
  it("a route query carries only warnings relevant to that route", async () => {
    const project = await openProject("scoped-warnings");
    try {
      const clean = await project.callEnvelope("get_full_hierarchy", { route: "/clean" });
      expect(clean.warnings.join("|")).not.toMatch(/ghost|missing/i);

      const broken = await project.callEnvelope("get_full_hierarchy", { route: "/broken" });
      const w = broken.warnings.join("|");
      expect(w).toMatch(/ghost/i);
      expect(w).not.toMatch(/missing/i);
    } finally {
      await project.close();
    }
  });

  it("project-wide queries carry only warnings from routes that produced a match", async () => {
    const project = await openProject("scoped-warnings");
    try {
      const focus = await project.callEnvelope("focus_on", { component: "CleanPage" });
      expect(focus.warnings.join("|")).not.toMatch(/ghost|missing/i);

      const text = await project.callEnvelope("find_by_text", { query: "clean" });
      expect(text.warnings.join("|")).not.toMatch(/ghost|missing/i);

      const broken = await project.callEnvelope("focus_on", { component: "BrokenPage" });
      const w = broken.warnings.join("|");
      expect(w).toMatch(/ghost/i);
      expect(w).not.toMatch(/missing/i);
    } finally {
      await project.close();
    }
  });
});
