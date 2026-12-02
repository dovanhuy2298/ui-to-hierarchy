import { describe, expect, it } from "vitest";
import { findComponents, openProject } from "./harness.js";

describe("contract harness", () => {
  it("calls get_full_hierarchy on a fixture and returns a validated envelope", async () => {
    const project = await openProject("starter");
    try {
      const env = await project.callEnvelope("get_full_hierarchy", { route: "/" });
      const [page] = findComponents(env.tree, "HomePage");
      expect(page).toBeDefined();
      expect(page?.file).toMatch(/app[\\/]page\.tsx$/);
      expect(page?.line).toBe(5);
      expect(findComponents(env.tree, "RootLayout")).toHaveLength(1);
    } finally {
      await project.close();
    }
  });

  it("surfaces an unmatched route as an envelope warning", async () => {
    const project = await openProject("starter");
    try {
      const env = await project.callEnvelope("get_full_hierarchy", { route: "/does-not-exist" });
      expect(env.warnings.join(" | ")).toMatch(/route not matched/);
    } finally {
      await project.close();
    }
  });

  it("fails loudly when the tool reports an error", async () => {
    const project = await openProject("starter");
    try {
      await expect(
        project.callEnvelope("get_full_hierarchy", { route: "no-leading-slash" }),
      ).rejects.toThrow();
    } finally {
      await project.close();
    }
  });
});
