import { describe, expect, it } from "vitest";
import { scoreTask, summarize } from "./score.js";

const ROOT = "C:/tmp/repo";

describe("scoreTask: is the expected file:line among the anchors a tool response reports?", () => {
  it("finds the task when an anchor has the expected file and line", () => {
    const text = `<> @ <synthetic>:0\n└── "Get Started" @ ${ROOT}/app/(marketing)/pricing/page.tsx:56`;
    const r = scoreTask(text, { file: "app/(marketing)/pricing/page.tsx", line: 56 }, ROOT);
    expect(r.found).toBe(true);
    expect(r.anchors).toBe(1);
  });

  it("does not find it when the file matches but the line is off", () => {
    const text = `A @ ${ROOT}/app/page.tsx:90`;
    expect(scoreTask(text, { file: "app/page.tsx", line: 22 }, ROOT).found).toBe(false);
  });

  it("honours the per-task line tolerance", () => {
    const text = `A @ ${ROOT}/app/page.tsx:23`;
    expect(scoreTask(text, { file: "app/page.tsx", line: 22, tolerance: 1 }, ROOT).found).toBe(true);
    expect(scoreTask(text, { file: "app/page.tsx", line: 22, tolerance: 0 }, ROOT).found).toBe(false);
  });

  it("does not find it when the line matches but the file differs", () => {
    const text = `A @ ${ROOT}/app/other.tsx:22`;
    expect(scoreTask(text, { file: "app/page.tsx", line: 22 }, ROOT).found).toBe(false);
  });

  it("does not confuse a file that merely ends with the expected name", () => {
    const text = `A @ ${ROOT}/app/my-page.tsx:22`;
    expect(scoreTask(text, { file: "app/page.tsx", line: 22 }, ROOT).found).toBe(false);
  });

  it("normalises Windows separators in reported paths", () => {
    const text = `A @ C:\\tmp\\repo\\app\\page.tsx:22`;
    expect(scoreTask(text, { file: "app/page.tsx", line: 22 }, ROOT).found).toBe(true);
  });

  it("accepts any of several acceptable answers", () => {
    const text = `A @ ${ROOT}/components/b.tsx:5`;
    const r = scoreTask(
      text,
      [
        { file: "components/a.tsx", line: 1 },
        { file: "components/b.tsx", line: 5 },
      ],
      ROOT,
    );
    expect(r.found).toBe(true);
  });

  it("reports not found for an empty or anchor-less response", () => {
    expect(scoreTask("No matches", { file: "a.tsx", line: 1 }, ROOT).found).toBe(false);
  });
});

describe("summarize", () => {
  it("computes found count and overall rate", () => {
    const s = summarize([{ found: true }, { found: false }, { found: true }, { found: true }]);
    expect(s).toEqual({ found: 3, total: 4, rate: 0.75 });
  });

  it("handles zero tasks", () => {
    expect(summarize([])).toEqual({ found: 0, total: 0, rate: 0 });
  });
});
