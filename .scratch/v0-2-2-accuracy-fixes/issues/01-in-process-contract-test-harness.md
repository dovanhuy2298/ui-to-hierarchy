# 01: In-process MCP contract test harness

**What to build:** A shared test helper that builds the MCP server, connects an in-memory transport and an MCP client, and points the tools at a given fixture project, so any test can call a tool and get a parsed envelope back without a build step or a spawned process. Include one small starter fixture and a test proving the helper works end to end (call the full-hierarchy tool, parse the result with the envelope schema, assert the expected route and a component with its file and line). This is the single seam every later ticket tests against. Existing tool tests already use an in-memory transport, so this consolidates that setup rather than inventing a new mechanism.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A helper exists that returns a connected client for a fixture project and cleans up afterwards
- [ ] A helper parses a tool response into the validated envelope and fails loudly on schema mismatch
- [ ] A starter fixture and one passing test demonstrate the full path through the real tool contract
- [ ] The helper needs no `pnpm build` and spawns no process
- [ ] Existing test suite stays green
