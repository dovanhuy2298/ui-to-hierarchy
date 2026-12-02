# 02: Resolve default exports and report true declaration lines

**What to build:** A component imported with a default import resolves to its source file and its real declaration line, instead of staying a bare unresolved leaf. This covers a default export declared inline, a default export that refers to a locally declared component, and the common pattern of declaring a function and exporting it later in an export list (today reported at the export statement instead of the declaration). Locally declared components report their declaration line, not the first call site. When an import still cannot be resolved, the output carries a warning that names the import, never a silent leaf.

**Blocked by:** 01 (in-process contract test harness)

**Status:** ready-for-agent

- [ ] Default-imported components resolve to the correct file and declaration line (inline default, reference-to-local default)
- [ ] A function declared then exported in an export list reports its declaration line; several components exported from one file each report their own line
- [ ] A locally declared component reports its declaration line, not its call site
- [ ] An unresolvable import produces a warning naming that import (test for the "uncertain" branch)
- [ ] One minimal fixture per pattern, asserted at the contract seam with targeted invariants
- [ ] Existing suite stays green; any changed snapshot is justified in the commit message
