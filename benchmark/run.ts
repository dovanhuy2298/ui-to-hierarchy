/**
 * Accuracy benchmark runner. Drives any built ui-hierarchy-mcp over real MCP stdio
 * against shallow clones of third-party Next.js repos (cloned outside this project;
 * their code is never installed or executed) and scores file:line answers.
 *
 *   npx tsx benchmark/run.ts --version 0.2.1          # published version (npm-installed to a temp dir)
 *   npx tsx benchmark/run.ts --cli ./dist/cli.js      # a local build
 *   Options: --tasks <extra.json> (repeatable, same shape as tasks.json; adds repos/tasks)
 *            --repos-dir <dir>  --out <results.json>  --label <name>
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { type Expected, scoreTask, summarize } from "./score.js";

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));

interface RepoSpec {
  url: string;
  sha: string;
}
interface TaskSpec {
  id: string;
  repo: string;
  prompt: string;
  tool: string;
  args: Record<string, unknown>;
  expected: Expected | Expected[];
}
interface TaskFile {
  repos?: Record<string, RepoSpec>;
  tasks?: TaskSpec[];
}

function parseArgs(argv: string[]) {
  const o: Record<string, string[]> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a?.startsWith("--")) (o[a.slice(2)] ??= []).push(argv[++i] ?? "");
  }
  return o;
}

async function ensureRepo(name: string, spec: RepoSpec, reposDir: string): Promise<string> {
  const dir = join(reposDir, name);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
    await run("git", ["init", "-q"], { cwd: dir });
    await run("git", ["remote", "add", "origin", spec.url], { cwd: dir });
    await run("git", ["fetch", "--depth", "1", "-q", "origin", spec.sha], { cwd: dir });
    await run("git", ["checkout", "-q", "FETCH_HEAD"], { cwd: dir });
  }
  return dir;
}

async function resolveCli(opts: Record<string, string[]>): Promise<{ cli: string; label: string }> {
  if (opts.cli?.[0]) return { cli: resolve(opts.cli[0]), label: opts.label?.[0] ?? "local" };
  const version = opts.version?.[0];
  if (!version) throw new Error("Pass --version <npm version> or --cli <path to cli.js>");
  const prefix = join(tmpdir(), "uih-bench-tool", version);
  const cli = join(prefix, "node_modules", "ui-hierarchy-mcp", "dist", "cli.js");
  if (!existsSync(cli)) {
    await mkdir(prefix, { recursive: true });
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    await run(npm, ["install", "--prefix", prefix, `ui-hierarchy-mcp@${version}`, "--silent"], {
      shell: process.platform === "win32",
    });
  }
  return { cli, label: opts.label?.[0] ?? version };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { cli, label } = await resolveCli(opts);
  const reposDir = resolve(opts["repos-dir"]?.[0] ?? join(tmpdir(), "uih-bench-repos"));

  const files: TaskFile[] = [JSON.parse(await readFile(join(here, "tasks.json"), "utf8"))];
  for (const f of opts.tasks ?? []) files.push(JSON.parse(await readFile(resolve(f), "utf8")));
  const repos: Record<string, RepoSpec> = Object.assign({}, ...files.map((f) => f.repos ?? {}));
  const tasks = files.flatMap((f) => f.tasks ?? []);

  const client = new Client({ name: "ui-hierarchy-benchmark", version: "0.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [cli], stderr: "ignore" }));

  const results = [];
  const repoDirs = new Map<string, string | Error>();
  for (const t of tasks) {
    const spec = repos[t.repo];
    let rec: Record<string, unknown> = { id: t.id, repo: t.repo, tool: t.tool, prompt: t.prompt, expected: t.expected };
    try {
      if (!spec) throw new Error(`unknown repo "${t.repo}"`);
      if (!repoDirs.has(t.repo)) {
        repoDirs.set(t.repo, await ensureRepo(t.repo, spec, reposDir).catch((e: Error) => e));
      }
      const dir = repoDirs.get(t.repo);
      if (typeof dir !== "string") throw new Error(`repo unavailable: ${dir?.message}`);
      const res = await client.callTool({
        name: t.tool,
        arguments: { ...t.args, projectRoot: dir, format: "markdown" },
      });
      const text = (res.content as { type: string; text?: string }[]).map((c) => c.text ?? "").join("\n");
      const score = scoreTask(text, t.expected, dir);
      rec = { ...rec, found: score.found, anchors: score.anchors, match: score.match, isError: res.isError === true };
    } catch (e) {
      rec = { ...rec, found: false, anchors: 0, error: (e as Error).message };
    }
    results.push(rec as { found: boolean });
    const r = rec as { id: string; found: boolean; anchors: number; error?: string };
    console.log(`${r.found ? "FOUND    " : "NOT FOUND"}  ${r.id}  (anchors: ${r.anchors})${r.error ? `  ERROR: ${r.error}` : ""}`);
  }
  await client.close();

  const summary = summarize(results);
  console.log(`\n${label}: ${summary.found}/${summary.total} found (${(summary.rate * 100).toFixed(0)}%)`);
  const out = resolve(opts.out?.[0] ?? join(here, "results", `${label}.json`));
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify({ label, cli: label, summary, results }, null, 2)}\n`);
  console.log(`wrote ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
