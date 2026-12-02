# 08: Scoped warnings, cleanup and v0.2.2 release

**What to build:** Close out the release. Warnings attach to the result they concern, so a response is not buried in unrelated project-wide warnings. Remove the unused exports in the MCP error module. Write the v0.2.2 release note listing exactly which patterns are now correct and which are known limits (everything under the spec's Out of Scope, plus the unverified patterns), and bump the version to 0.2.2. The release must be a drop-in upgrade: no change to tool names, parameters, or output shape beyond the additive directive marker.

**Blocked by:** 02, 03, 04, 05, 06, 07

**Status:** ready-for-agent

- [ ] A route query returns only warnings relevant to that route's result
- [ ] Unused exports in the MCP error module are removed with no behaviour change
- [ ] Release note for v0.2.2 lists fixed patterns and known limits, and says upgrade is drop-in
- [ ] Version bumped to 0.2.2
- [ ] Full suite, type check and build are green
