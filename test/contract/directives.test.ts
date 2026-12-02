import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ContractProject, findComponents, openProject } from "./harness.js";

describe("client/server directives and text nodes", () => {
  let project: ContractProject;
  beforeAll(async () => {
    project = await openProject("directives");
  });
  afterAll(async () => {
    await project.close();
  });

  it("marks use client / use server components in JSON and omits it otherwise", async () => {
    const env = await project.callEnvelope("get_full_hierarchy", { route: "/" });
    const root = env.tree;
    expect(findComponents(root, "Counter")[0]?.directive).toBe("use client");
    expect(findComponents(root, "Actions")[0]?.directive).toBe("use server");
    expect(findComponents(root, "Plain")[0]?.directive).toBeUndefined();
  });

  it("shows the markers in markdown on the right lines only", async () => {
    const md = await project.callMarkdown("get_full_hierarchy", { route: "/" });
    const line = (n: string) => md.split("\n").find((l) => l.includes(`<${n}>`)) ?? "";
    expect(line("Counter")).toContain("client");
    expect(line("Actions")).toContain("server");
    expect(line("Plain")).not.toMatch(/client|server/);
  });

  it("escapes quotes so text nodes are not rendered as \"\"\"\"", async () => {
    const md = await project.callMarkdown("get_full_hierarchy", { route: "/" });
    expect(md).toContain('"\\"Hi\\""');
  });
});
