# Phase 3F validation source reference

- Authoritative product PR: #44
- Exact corrected source head: `e8131d69b16e369361d8b34d1ff028aba1bc2663`
- Purpose of this validation-only branch: run the repository's pull-request quality workflow against the exact P3F product source.
- The previous run #50455566549 failed TypeScript because the initial P3F source omitted an import for `MAX_ORDER_REQUEST_LINES`; the import has been added on the product branch.
- This file exists only on the validation mirror branch. It must not be merged into `main`.
