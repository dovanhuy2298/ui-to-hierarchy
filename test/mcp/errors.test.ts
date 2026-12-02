import { describe, expect, it } from "vitest";
import { internalError } from "../../src/mcp/errors.js";
import { firstText } from "../helpers.js";

describe("internalError", () => {
  it("returns isError: true", () => {
    const result = internalError("foo", new Error("boom"));
    expect(result.isError).toBe(true);
  });

  it("includes tool name and error message in text", () => {
    const result = internalError("foo", new Error("boom"));
    const text = firstText(result);
    expect(text).toContain("foo");
    expect(text).toContain("boom");
  });

  it("does NOT include stack trace in text", () => {
    const err = new Error("boom");
    const result = internalError("foo", err);
    const text = firstText(result);
    expect(text).not.toContain("at ");
    expect(text).not.toContain("Error: boom\n");
  });

  it("handles non-Error (string) gracefully", () => {
    const result = internalError("bar", "oops");
    expect(result.isError).toBe(true);
    expect(firstText(result)).toContain("oops");
  });
});
