# Accuracy benchmark

Real tasks against shallow clones of third-party Next.js App Router repos, answered through the real MCP stdio client. A task is "found" when a tool response reports a `file:line` anchor equal to the expected one (within the optional `tolerance`).

Repos are cloned (pinned by SHA) into the OS temp dir, outside this project. Nothing from them is installed or executed.

```
npx tsx benchmark/run.ts --version 0.2.1        # published version, npm-installed to a temp dir
npx tsx benchmark/run.ts --cli ./dist/cli.js    # any local build
npx vitest run --config benchmark/vitest.config.ts   # scoring-logic tests
```

Results are written to `benchmark/results/<label>.json`.

## Adding your own tasks

Do not edit the runner. Put tasks in a JSON file with the same shape as `tasks.json` (`repos` is optional if the repo is already declared) and pass `--tasks my-tasks.json`, or append to `tasks.json`. `expected.line` is the line of the opening tag / declaration you would edit; `expected` may be an array when several answers are acceptable. Tools: `find_by_text` (`query`), `find_by_style` (`class_or_prop`), `focus_on` (`component`), `get_full_hierarchy` (`route`).

## Baseline

`results/0.2.1.json`: v0.2.1, 3 of 12 found (25%). Ground truth was written by reading the pinned sources; it is a starting point, review it before relying on it.
