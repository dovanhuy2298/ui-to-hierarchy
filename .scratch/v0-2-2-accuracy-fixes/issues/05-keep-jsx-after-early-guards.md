# 05: Keep page JSX after early notFound/redirect guards

**What to build:** A page that starts with an early guard (for example "if the record is missing, call the not-found function or redirect") still shows its real content. The guard is represented as a conditional, and the JSX that follows appears on the non-guard path, so an agent can find the content to edit instead of seeing only the guard.

**Blocked by:** 01 (in-process contract test harness)

**Status:** ready-for-agent

- [ ] A page with a leading not-found guard shows both the guard conditional and the full JSX after it
- [ ] A page with a leading redirect guard behaves the same way
- [ ] A page with several sequential guards keeps the remaining JSX after the last one
- [ ] A function that never reaches JSX (guard only, or no return) yields a warning rather than an empty-looking tree (test for the "uncertain" branch)
- [ ] Existing suite stays green; changed snapshots justified
