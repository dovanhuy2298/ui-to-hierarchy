# 03: Recognise forwardRef, memo and dynamic components

**What to build:** Components defined through `forwardRef`, `memo`, or the framework's lazy-loading helper are treated as components, so UI-library style components can be found by name. Wrapped components report their declaration as the anchor; a lazy component reports the file it actually loads, not the line where it is used. A wrapper the tool does not understand (for example a custom higher-order component) produces a warning, never a silently dropped node.

**Blocked by:** 02 (default exports and declaration lines)

**Status:** ready-for-agent

- [ ] A `forwardRef` component declared and exported later is found by name with the correct declaration line
- [ ] A `memo` component is found by name with the correct declaration line
- [ ] A lazy-loaded component reports the target file it loads, not the usage line
- [ ] An unrecognised wrapper yields a warning (test for the "uncertain" branch)
- [ ] `memo` and lazy cases use synthetic fixtures (no real-world instance was found); the spec marks their behaviour as intended, not observed
- [ ] Existing suite stays green
