# Phase 3C validation reference — retry 3

This docs-only marker is based on the corrected PR #39 source tree.

Source PR head: bb0d6edb32aca856dbe4219270c25aa94510269d

Only this marker document is added on this validation branch. Application, component, route and Playwright test files are identical to the PR source head.

This revision adds the missing SUBMITTED queue filter, a seventh fabricated sample in the SUBMITTED state, corrects a sample itemCount to match its line list, and adds a Playwright test for the submitted-state filter.

The prior validation run #50448182645 validated an earlier PR source snapshot (77 tests). This retry validates the final P3C source changes.
