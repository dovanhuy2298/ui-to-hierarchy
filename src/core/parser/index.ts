import { readFileSync } from "node:fs";
import { parse, type ParseError, type ParserPlugin } from "@babel/parser";
import type {
  ClassDeclaration,
  ExportDefaultDeclaration,
  ExportNamedDeclaration,
  FunctionDeclaration,
  Statement,
  VariableDeclaration,
} from "@babel/types";
// Type-only import of parser-level contracts (ParseContext, ParseResult).
// The adapter island invariant (D-11) forbids runtime coupling; `import type`
// is erased at compile time and produces no runtime edge from src/core/ to
// src/adapters/. Plan 03-02 explicitly acknowledges this exception.
// biome-ignore lint/style/noRestrictedImports: type-only import; erased at compile time (D-11 island invariant unaffected)
import type { ParseContext, ParseResult } from "../../adapters/types.js";
import { toForwardSlash } from "../paths.js";
import { PARSER_PLUGINS } from "./plugins.js";

type BabelParseReturn = ReturnType<typeof parse>;

/**
 * collectDeclLines — Phase 8 / POLISH-03 D-01.
 *
 * Flat walk over `program.body` building a name→declaration-line map for
 * top-level bindings AI agents are likely to ask about. Component
 * declarations are top-level by convention, so a flat scan is sufficient —
 * no @babel/traverse required.
 *
 * Recorded:
 *   - Named `FunctionDeclaration`
 *   - `VariableDeclarator` with Identifier id and a callable-like init:
 *     arrow/function, plus `CallExpression` (forwardRef/memo/HOCs) and
 *     `TaggedTemplateExpression` (styled-components) — WR-02. These are
 *     the dominant real-world wrapped-component shapes; recording them
 *     prevents silent fallback to `line: 1`.
 *   - Named `ClassDeclaration`
 *   - `ExportSpecifier` re-export names (`export { X as Y } from "..."`)
 *   - Named function/class wrapped in `ExportNamedDeclaration` / `ExportDefaultDeclaration`
 *
 * Not recorded: anonymous default exports (no binding name) — callers fall
 * back to `line: 1` per D-03.
 */
function collectDeclLines(body: Statement[]): Map<string, number> {
  const out = new Map<string, number>();

  const recordFunction = (node: FunctionDeclaration): void => {
    const id = node.id;
    if (id && id.name) {
      const line = id.loc?.start.line ?? node.loc?.start.line;
      if (line !== undefined) out.set(id.name, line);
    }
  };

  const recordClass = (node: ClassDeclaration): void => {
    const id = node.id;
    if (id && id.name) {
      const line = id.loc?.start.line ?? node.loc?.start.line;
      if (line !== undefined) out.set(id.name, line);
    }
  };

  const recordVariable = (node: VariableDeclaration): void => {
    for (const decl of node.declarations) {
      if (decl.id.type !== "Identifier") continue;
      const init = decl.init;
      if (!init) continue;
      // WR-02: also record callable-like wrappers — `forwardRef(...)`,
      // `memo(...)`, `styled.div\`...\`` are the dominant real-world
      // component shapes. Without these, we'd silently fall back to
      // `line: 1` for a large fraction of production components.
      const callableLike =
        init.type === "ArrowFunctionExpression" ||
        init.type === "FunctionExpression" ||
        init.type === "CallExpression" ||
        init.type === "TaggedTemplateExpression";
      if (!callableLike) continue;
      const line = decl.id.loc?.start.line ?? decl.loc?.start.line;
      if (line !== undefined) out.set(decl.id.name, line);
    }
  };

  // Export-list specifiers (`export { A, B as C }`) resolved after the body walk
  // so they point at the LOCAL declaration line instead of the export statement.
  const pendingSpecs: Array<{ exported: string; local: string; fallback: number }> = [];
  let pendingDefaultRef: string | null = null;

  const recordNamedExport = (node: ExportNamedDeclaration): void => {
    const inner = node.declaration;
    if (inner) {
      if (inner.type === "FunctionDeclaration") recordFunction(inner);
      else if (inner.type === "ClassDeclaration") recordClass(inner);
      else if (inner.type === "VariableDeclaration") recordVariable(inner);
    }
    for (const spec of node.specifiers) {
      if (spec.type !== "ExportSpecifier") continue;
      const exported = spec.exported;
      // `exported` is Identifier | StringLiteral; only Identifier has `.name`.
      if (exported.type !== "Identifier") continue;
      const line = exported.loc?.start.line ?? spec.loc?.start.line;
      if (line === undefined) continue;
      if (!node.source && spec.local.type === "Identifier") {
        pendingSpecs.push({ exported: exported.name, local: spec.local.name, fallback: line });
      } else {
        out.set(exported.name, line);
      }
    }
  };

  const recordDefaultExport = (node: ExportDefaultDeclaration): void => {
    const inner = node.declaration;
    // Only named declarations get an entry; anonymous arrow/function/class
    // defaults are intentionally skipped (D-03 fallback covers them).
    if (inner.type === "FunctionDeclaration" && inner.id) recordFunction(inner);
    else if (inner.type === "ClassDeclaration" && inner.id) recordClass(inner);

    // The "default" entry lets default imports resolve to a declaration line.
    if (inner.type === "Identifier") {
      pendingDefaultRef = inner.name; // `export default Foo` -> Foo's declaration line
    } else {
      const line = inner.loc?.start.line ?? node.loc?.start.line;
      if (line !== undefined) out.set("default", line);
    }
  };

  for (const stmt of body) {
    switch (stmt.type) {
      case "FunctionDeclaration":
        recordFunction(stmt);
        break;
      case "ClassDeclaration":
        recordClass(stmt);
        break;
      case "VariableDeclaration":
        recordVariable(stmt);
        break;
      case "ExportNamedDeclaration":
        recordNamedExport(stmt);
        break;
      case "ExportDefaultDeclaration":
        recordDefaultExport(stmt);
        break;
      default:
        // Skip imports, type-only statements, expression statements, etc.
        break;
    }
  }

  for (const { exported, local, fallback } of pendingSpecs) {
    out.set(exported, out.get(local) ?? fallback);
  }
  if (pendingDefaultRef !== null) {
    const line = out.get(pendingDefaultRef);
    if (line !== undefined) out.set("default", line);
  }

  return out;
}

/**
 * parseFile — PARSE-01 + D-02 (per-call AST cache).
 *
 * Pure function over `ParseContext`. Reads `absPath`, parses with the locked
 * plugin set + `errorRecovery: true`, and returns a discriminated `ParseResult`
 * (no throws). Result is cached on the forward-slash absolute path so re-entry
 * (e.g. barrel chasing in the resolver) returns the same object via `===`.
 *
 * - Read failures and unrecoverable Babel ParseErrors map to `{ kind: "error" }`.
 * - Recoverable parse errors keep `{ kind: "ok" }` and append a warning to
 *   `ctx.warnings` so downstream layers can surface them via the MCP envelope.
 */
export function parseFile(ctx: ParseContext, absPath: string): ParseResult {
  const norm = toForwardSlash(absPath);
  const cached = ctx.astCache.get(norm);
  if (cached) return cached;

  let source: string;
  try {
    source = readFileSync(absPath, "utf8");
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const result: ParseResult = { kind: "error", message: `read failed: ${message}`, line: 0 };
    ctx.astCache.set(norm, result);
    return result;
  }

  let ast: BabelParseReturn;
  try {
    ast = parse(source, {
      sourceType: "module",
      sourceFilename: absPath,
      plugins: PARSER_PLUGINS as ParserPlugin[],
      errorRecovery: true,
    });
  } catch (err: unknown) {
    const parseErr = err as ParseError | undefined;
    const line = parseErr?.loc?.line ?? 1;
    const message = err instanceof Error ? err.message : String(err);
    const result: ParseResult = { kind: "error", message, line };
    ctx.astCache.set(norm, result);
    return result;
  }

  const recovered = ast.errors?.length ?? 0;
  if (recovered > 0) {
    ctx.warnings.push(`parser recovered from ${recovered} error(s) in ${norm}`);
  }

  const declLines = collectDeclLines(ast.program.body);

  const result: ParseResult = { kind: "ok", ast, source, declLines };
  ctx.astCache.set(norm, result);
  return result;
}
