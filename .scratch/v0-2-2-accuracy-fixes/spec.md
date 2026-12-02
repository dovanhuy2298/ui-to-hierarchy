Status: ready-for-agent

# v0.2.2 — Accuracy fixes for the Next.js App Router tree

## Problem Statement

An AI coding agent calls ui-hierarchy-mcp to find the exact component to edit, and trusts the tree it gets back. A dogfooding run of the published v0.2.1 against five real open-source Next.js App Router projects (58 tool calls, no crashes) showed the tree is frequently wrong or incomplete in ways that send the agent to the wrong place:

- Components imported with a default import never resolve, so they stay bare leaves with an "unresolved" warning (seen on 100% of default imports inspected).
- Components defined through `forwardRef`, `memo`, or `next/dynamic` are not recognised as components, or report the usage line instead of the declaration line.
- The reported declaration line is wrong for the common "declare a function, export it later in a list" pattern (e.g. a component declared at line 22 is reported at the export statement far below).
- The page is injected into the layout at the wrong place. The slot where a layout renders its page is chosen by a line-number heuristic, so the page can land inside a nav or sidebar while the real main area shows empty (seen on 3 of 5 projects, roughly a third of inspected routes).
- Everything after an early guard such as "if the record is missing, call notFound" is dropped, so pages that start with such a guard show only the guard.
- Route matching is wrong in two ways: a page inside a route group at the root is reported as "route not matched", and a specific route (e.g. a dashboard page) can resolve to a catch-all page instead, with no warning at all.
- Whether a node is a client or server component is not shown in the output, even though the source marks it.

The worst failure is the silent one: the tool returns a plausible-looking but wrong tree with no warning. An agent cannot tell a good answer from a bad one, so it edits the wrong file.

## Solution

Ship v0.2.2 as a bug-fix release that makes the tree for a given route correct for these patterns, and — where the tool genuinely cannot be sure — says so explicitly instead of guessing. From the agent's point of view: component locations are accurate (right file, right declaration line), the page appears where the layout actually renders it, guarded pages still show their real content, the right route is matched, and client/server boundaries are visible.

Governing rule for this release and later ones: **the tool never returns a confidently wrong result.** When a route has several plausible candidates, an import cannot be resolved, or a slot cannot be determined, the output carries a warning or an explicit "unresolved" marker rather than a silent best guess.

## User Stories

1. As an AI coding agent, I want components imported with a default import to resolve to their source file and declaration line, so that I edit the correct file instead of seeing a bare unresolved leaf.
2. As an AI coding agent, I want a component exported as the default export of a file (declared inline, or declared first and exported by name later) to be found, so that default-export-heavy codebases are fully navigable.
3. As an AI coding agent, I want components wrapped in `forwardRef` to be treated as components, so that UI-library style components can be located by name.
4. As an AI coding agent, I want components wrapped in `memo` to be treated as components, so that memoized components are not invisible to the tree.
5. As an AI coding agent, I want a component created with `next/dynamic` to point at the file it actually loads, so that I edit the implementation and not just the line that uses it.
6. As an AI coding agent, I want the declaration line (not the usage line) reported for locally declared components, so that file:line anchors are exact edit locations.
7. As an AI coding agent, I want the correct declaration line when a component is declared as a function and exported later in an export list, so that I am not sent to the export statement.
8. As an AI coding agent, I want the correct declaration line for several components exported from one file, so that each has its own distinct anchor.
9. As an AI coding agent, I want a layout's page to appear exactly where the layout renders its `children`, so that I understand which wrapper really surrounds the page.
10. As an AI coding agent, I want the page not to be attached to an unrelated earlier sibling (nav, aside, header), so that I do not edit the wrong container.
11. As an AI coding agent, I want the main area of a layout to show the page when the layout renders `children` inside it, so that the tree matches what the user sees.
12. As an AI coding agent, I want children passed through a wrapper component (`<Shell>{children}</Shell>`) to appear under that wrapper, so that nesting reflects the real render tree.
13. As an AI coding agent, I want a layout that renders `children` conditionally to keep the slot inside its branch, so that conditional rendering is preserved.
14. As an AI coding agent, I want a layout that does not render `children` at all to produce a warning, so that I am not shown a page attached to nothing.
15. As an AI coding agent, I want the real JSX of a page to be shown even when the page begins with an early `notFound()` / redirect guard, so that I can still find the content to edit.
16. As an AI coding agent, I want the guard itself represented as a conditional, with the content that follows it shown on the non-guard path, so that I understand both outcomes.
17. As an AI coding agent, I want a page inside a route group at the root of the app to match the root URL, so that the home page is never reported as "route not matched".
18. As an AI coding agent, I want a specific static route to win over a dynamic route, and a dynamic route to win over a catch-all, so that I get the page the user is looking at.
19. As an AI coding agent, I want a specific route nested under a route group (for example a dashboard) not to be swallowed by an unrelated catch-all, so that I am not given a wrong page.
20. As an AI coding agent, I want identical-looking outputs for different routes to be impossible by construction when the routes are different pages, so that matching bugs cannot hide.
21. As an AI coding agent, I want a warning when more than one page is a plausible match for a route, so that I know the result is ambiguous.
22. As an AI coding agent, I want the "route not matched" message to list nearby candidate routes, so that I can correct my input quickly.
23. As an AI coding agent, I want nodes marked `"use client"` to show that marker in the output, so that I know where client interactivity and hooks may be used.
24. As an AI coding agent, I want nodes marked `"use server"` to show that marker, so that I can reason about server actions.
25. As an AI coding agent, I want the marker visible in both markdown and JSON output, so that either format gives the same information.
26. As an AI coding agent, I want an unresolved import to produce a clear warning naming the import, so that I know the tree is incomplete at that point rather than assuming a leaf.
27. As an AI coding agent, I want warnings relevant to my query to be distinguishable from unrelated project-wide noise, so that I can act on them.
28. As the maintainer, I want each reported failure reproduced by a minimal fixture project, so that regressions are caught without vendoring large repositories.
29. As the maintainer, I want every fix to include a test for the "uncertain" branch, so that the never-confidently-wrong rule is enforced, not just stated.
30. As the maintainer, I want text nodes not to render as empty-looking `"""`, so that markdown output is readable.
31. As the maintainer, I want orphan exports in the MCP error module removed, so that the codebase carries no dead surface.
32. As a user of the npm package, I want v0.2.2 to be a drop-in upgrade with no change to tool names, parameters, or output shape, so that nothing I configured breaks.
33. As a user of the npm package, I want the release note to list exactly which patterns are now correct and which are known-limited, so that I know what to trust.
34. As an AI coding agent, I want a re-run on an unchanged project to give the same tree, so that results are deterministic.

## Implementation Decisions

- **Scope is a bug-fix release.** No new tools, no new parameters, no output-format changes, no relative-path change (those belong to v0.3.0). The envelope and tree schemas stay compatible; the only schema-adjacent addition is surfacing the client/server directive on nodes, and it must be additive (optional) so existing consumers keep working.
- **Governing rule:** never a confidently wrong result. Ambiguity and failure to resolve surface as warnings or explicit unresolved markers. This rule applies to every module touched below and is recorded as a project decision.
- **Import resolution:** the resolver must map a default import to the default export of the target file. The default export may be a named declaration, an anonymous inline default, or a reference to a local declaration exported by name; all three must resolve to the underlying component and its true declaration line.
- **Component recognition:** a component is recognised when its declaration is wrapped by `forwardRef`, `memo`, or the lazy-loading helper from the framework. For wrapped/lazy components, the reported anchor is the declaration (or, for lazy, the target file it loads), not the usage line. Plain higher-order-component wrapping is out of scope unless trivially covered by the same mechanism; if unrecognised it must warn, not silently drop.
- **Declaration lines:** line lookup must follow a name to its declaration regardless of whether it is exported inline, through an export list, or as a default export. Locally declared components must report the declaration line, not the first call-site.
- **Children slot:** replace the line-number heuristic with syntactic detection of the layout's `children` reference in its returned JSX. The page node is attached at that reference. If the layout renders `children` conditionally, the slot stays inside that conditional. If no reference exists, emit a warning and do not attach the page to an arbitrary sibling.
- **Early guards:** a leading guard that returns or calls a not-found/redirect function is modelled as a conditional whose continuation is the remaining returned JSX, instead of terminating the page's tree.
- **Route matching:** root-level pages inside route groups are candidates for the root URL. Candidate ranking is static before dynamic before catch-all (optional catch-all last). Route groups do not contribute URL segments but must not change ranking between otherwise equal candidates. When multiple candidates remain equally plausible, return the best-ranked one **and** a warning naming the others. "Route not matched" includes a short list of nearest candidate routes.
- **Directives:** the existing parse of file-level runtime directives must be carried through to the tree nodes so the marker appears in both markdown and JSON output. The marker belongs on the node for the component, taken from the file that declares it.
- **Warnings scoping:** warnings are attached to the result they concern. Project-wide warnings unrelated to the matched route should not be repeated in every response. (Minimal change; full output-size work is v0.3.0.)
- **Text node rendering:** text nodes render their text legibly rather than as an empty-looking quoted string.
- **Cleanup:** remove the unused exports in the MCP error module.
- **Out-of-scope behaviours must degrade loudly:** patterns not handled in this release (see Out of Scope) must keep producing a warning or a leaf, never a fabricated structure.

## Testing Decisions

- **One seam, at the highest level:** exercise the real MCP tool contract in-process — create the server, connect an in-memory transport and an MCP client, call the tools against a fixture project, and assert on the returned envelope and tree (parsed with the envelope schema). This is the surface the agent uses, and it needs no build step.
- **What makes a good test:** assert external behaviour only — which component is found, which file and declaration line it reports, where the page sits in the tree, which route matched, what warnings appear — never internal function calls or intermediate data structures. A refactor that keeps behaviour must not break tests.
- **Fixtures:** one minimal fixture project per failure pattern, containing only the code that triggers it (default-export import; forwardRef/memo/dynamic component; function-plus-export-list declaration; layout with children after sibling subtrees; children passed through a wrapper; early not-found guard; route group at root; static vs dynamic vs catch-all precedence; client/server directives; ambiguous route; layout with no children reference). Each fixture's expected tree is asserted with targeted invariants for focused cases and a file snapshot of the markdown output for the larger layout cases, following the project's existing testing convention.
- **Every fix gets an "uncertain" test** proving a warning/unresolved marker is emitted instead of a guess (ambiguous route, unresolved import, layout without children).
- **Prior art:** existing in-process server tests, the existing fixtures under the test fixtures directory, the markdown renderer snapshots, and the spawned-binary integration suite. The existing unit tests for the parser, resolver, and renderers stay as they are as a safety net; the new tests do not replace them.
- **Regression gate:** the existing full suite must stay green. Behaviour-changing fixes to matching and children placement will legitimately change some existing snapshots; each such change must be reviewed and justified in the PR/commit, not blindly updated.
- **Benchmark (supporting, not a gate for this release):** capture the v0.2.1 baseline on the ~10-task benchmark so the v0.3.0 target can be set against a measured number.

## Out of Scope

- Expanding the bodies of resolved components into the tree, and any project-wide component index (v0.3.0).
- Making `focus_on`, `find_by_text`, `find_by_style` find components that are not in the route-level tree (v0.3.0, needs the index).
- Parallel and intercepting routes, and `loading` / `error` / `not-found` / `template` files (v0.3.0).
- Workspace monorepo package resolution and workspace tsconfig inheritance (v0.3.0).
- Relative paths in output, de-duplicating `find_*` results across routes, result limits, `maxDepth` (v0.3.0; these change the output format).
- React Native / Expo, Pages Router, Vue, Svelte.
- Auto-detecting installed agents, template-upgrade detection by hash, transcript export.
- Higher-order-component wrapping beyond what the `forwardRef`/`memo` mechanism covers.

## Further Notes

- Evidence base: two read-only dogfooding runs of the published v0.2.1 package through the real MCP stdio client against vercel/commerce, shadcn taxonomy, a Tailwind Next.js blog starter, an email-client demo, a subscription-payments demo, plus nextgram, next-forge, and ai-chatbot for the follow-up. Findings above come from those runs; the exact root cause of the specific-route-resolves-to-catch-all case was inferred from reading the code and should be confirmed first when writing its fixture.
- Not verified by the survey: `React.lazy`, `memo` and HOC wrappers in the wild (no instances found), `template.tsx`, and a UI-library barrel file. Fixtures for these must be built synthetically, and the spec's behaviour for them should be treated as intended, not observed.
- This spec is the input for the v0.2.2 work; issues live in the local-markdown tracker.
- Versioning: patch bump to v0.2.2; release note lists fixed patterns and known limits.
