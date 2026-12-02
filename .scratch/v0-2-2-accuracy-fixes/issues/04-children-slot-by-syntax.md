# 04: Attach the page at the layout's real children slot

**What to build:** A layout's page appears exactly where that layout renders `children`, not wherever a line-number heuristic lands. Today the page can end up inside an earlier nav or sidebar while the real main area shows empty. The slot is found from the layout's returned JSX: a direct reference, a reference inside a wrapper component, or a reference inside a conditional (the slot stays inside its branch). If the layout never renders `children`, the output warns instead of attaching the page to an arbitrary sibling.

**Blocked by:** 01 (in-process contract test harness)

**Status:** ready-for-agent

- [ ] A layout with nav/header subtrees before `{children}` in main puts the page under main, not under the nav
- [ ] `children` passed through a wrapper component appears under that wrapper
- [ ] `children` inside a conditional stays inside its branch
- [ ] A layout with no `children` reference produces a warning and does not attach the page to an unrelated node (test for the "uncertain" branch)
- [ ] Fixtures reproduce the real-world shape (marketing-style layout, sidebar docs layout); markdown snapshot for the larger layouts
- [ ] Reviewed and justified diffs for any existing snapshot that changes; suite green
