export interface Expected {
  /** Path relative to the repo root, forward slashes. */
  file: string;
  /** 1-based line of the element/declaration a developer would edit. */
  line: number;
  /** Accepted distance from `line` (default 0 = exact). */
  tolerance?: number;
}

export interface TaskScore {
  found: boolean;
  /** Number of file:line anchors the response reported. */
  anchors: number;
  /** The anchor that satisfied the expectation, if any. */
  match?: string;
}

const norm = (p: string) => p.replace(/\\/g, "/");

/** Matches "<anything> @ <path>:<line>" anchors in the markdown output. */
const ANCHOR = /@ (.+?):(\d+)\s*$/gm;

/** Does the response report an anchor at (one of) the expected file:line? */
export function scoreTask(
  responseText: string,
  expected: Expected | Expected[],
  repoRoot: string,
): TaskScore {
  const accepted = Array.isArray(expected) ? expected : [expected];
  const root = norm(repoRoot).replace(/\/+$/, "");
  let anchors = 0;
  let match: string | undefined;
  for (const m of responseText.matchAll(ANCHOR)) {
    const file = norm(m[1] ?? "");
    if (file === "<synthetic>") continue;
    anchors++;
    const line = Number(m[2]);
    const rel = file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file;
    const hit = accepted.some(
      (e) => rel === norm(e.file) && Math.abs(line - e.line) <= (e.tolerance ?? 0),
    );
    if (hit && !match) match = `${rel}:${line}`;
  }
  return match ? { found: true, anchors, match } : { found: false, anchors };
}

export function summarize(results: { found: boolean }[]) {
  const found = results.filter((r) => r.found).length;
  const total = results.length;
  return { found, total, rate: total === 0 ? 0 : found / total };
}
