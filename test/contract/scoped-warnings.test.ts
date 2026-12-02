import { describe, expect, it } from "vitest";
import { openProject } from "./harness.js";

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
