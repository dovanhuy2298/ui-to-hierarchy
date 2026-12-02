# 07: Show client/server directives and readable text nodes

**What to build:** Nodes show whether their component is a client or server component, so an agent knows where hooks and interactivity are allowed. The `"use client"` / `"use server"` marker declared in a component's file appears on that component's node in both markdown and JSON output. The addition is optional and additive in the schema so existing consumers do not break. Text nodes also render their text legibly instead of an empty-looking quoted string in markdown.

**Blocked by:** 01 (in-process contract test harness)

**Status:** ready-for-agent

- [ ] A component in a `"use client"` file shows the client marker in markdown and in JSON
- [ ] A component in a `"use server"` file shows the server marker in both formats
- [ ] A component with no directive shows no marker (no false positives)
- [ ] The schema change is additive and optional; existing envelope validation still passes
- [ ] Text nodes render readable text in markdown
- [ ] Existing suite stays green; changed snapshots justified
