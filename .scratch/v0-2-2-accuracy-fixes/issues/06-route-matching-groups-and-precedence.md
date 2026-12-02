# 06: Route matching for root groups and candidate precedence

**What to build:** The right page is matched for a given URL. A page inside a route group at the root matches the root URL instead of reporting "route not matched". Candidates are ranked static before dynamic before catch-all (optional catch-all last), and route groups never contribute URL segments or change ranking between otherwise equal candidates. A specific route nested under a group, such as a dashboard, must not be swallowed by an unrelated catch-all. When several candidates remain equally plausible, the tool returns the best-ranked one together with a warning naming the others; "route not matched" lists the nearest candidate routes.

**Start by reproducing:** the survey inferred (from reading code, not by running) that first-match-wins is the cause of specific routes resolving to a catch-all. Reproduce the failure with a minimal fixture first and confirm the real cause before changing the matching logic.

**Blocked by:** 01 (in-process contract test harness)

**Status:** ready-for-agent

- [ ] A root-level page inside a route group matches the root URL
- [ ] Static beats dynamic, dynamic beats catch-all, optional catch-all is last
- [ ] A specific route under a route group is not resolved to a catch-all page; two different pages never produce identical output
- [ ] Equally plausible candidates give the best match plus a warning listing the others (test for the "uncertain" branch)
- [ ] "Route not matched" includes nearby candidate routes
- [ ] Root cause of the catch-all case is confirmed and noted in the commit message
- [ ] Existing suite stays green; changed snapshots justified
