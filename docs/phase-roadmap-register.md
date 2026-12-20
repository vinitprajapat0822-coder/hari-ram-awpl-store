# Hari Ram AWPL Store — phase register

**Register date:** 20 December 2026  
**Purpose:** Count and status of phase labels explicitly defined in the current PR stack.  
**Important:** This is a register of defined phases, not a claim that the entire future product roadmap has a fixed endpoint.

| # | Phase | Primary record | Current status |
|---:|---|---|---|
| 1 | P0 — WhatsApp cart/performance foundation | PR #31 | Implemented in the product stack; not merged |
| 2 | P1 — Hindi descriptions / English product names | PR #32 | Implemented in the product stack; not merged |
| 3 | P2A — Seller-reviewed order-request contract | PR #33 | Domain contract and pure state policy implemented; no live order backend |
| 4 | P2B — Readiness and compliance gate | PR #35 | Checklist documented; owner/legal/environment approvals still blocked |
| 5 | P2C — Verified nearest-store routing foundation | PR #36 | Offline eligibility foundation and UI validated; live store data/policy remain unconfigured |
| 6 | P3A — Seller order-management contracts | PR #37 | Typed contracts and synthetic tests implemented |
| 7 | P3B — Seller order API/backend readiness | PR #38 and PR #41 | Architecture handoff, read-only preflight and threat-model draft recorded; backend implementation blocked by G1–G3 |
| 8 | P3C — Synthetic seller workspace | PR #39 | Read-only demo prototype validated |
| 9 | P3D — Synthetic customer status preview | PR #40 | Read-only demo timeline validated |
| 10 | P3E — Offline contract boundary hardening | PR #42 | Exact defined CI slice passed |
| 11 | P3F — Seller queue response contract | PR #44 | Exact defined CI slice passed |
| 12 | P3G — Seller detail response contract | PR #47 | Exact defined CI slice passed |
| 13 | P3H — Customer status response contract | PR #51 | Implementation and exact application/test-tree CI passed; draft pending release review |
| 14 | P3I — Customer lookup security contract | PR #53 | Design contract complete; validation mirror CI run #50577726915 passed on an application/test tree identical to PR #53 (only one validation-marker document differs); product PR remains draft/unmerged |
| 15 | P3J — Tracking credential lifecycle and customer recovery contract | PR #55 | Documentation/design contract complete; exact-tree validation mirror CI run #50579568059 passed; product PR remains draft/unmerged |
| 16 | P3K — Customer notification, consent and delivery contract | PR #57 | Documentation-only contract complete; exact-tree validation mirror CI run #50580071551 passed; product PR remains draft/unmerged; WhatsApp eligibility still requires G1 classification |
| 17 | P3L — Seller stock confirmation and order-decision preview | PR #59 | Pure decision policy and synthetic preview validated by exact-head workflow #50581055769 and updated-head run #50581511016; product PR remains draft/unmerged; no live inventory or order updates |
| 18 | P3M — Inventory snapshot and atomic reservation contract | PR #61 | Pure ATP evaluator, freshness validation, concurrency/reservation design and tests passed exact-head workflow #50582139102; draft/unmerged; no inventory provider or reservation writes |

## Current count

**18 phase labels are now defined through P3M.** This is the current defined-phase count, not a final project total. The repository still has no approved master roadmap that defines the final phase or number of phases after P3M. Any P3N/P4+ scope must be added only after its objective, dependencies and acceptance criteria are agreed.

## Updated delivery priority

The next operational value should come from real seller-reviewed order acceptance and stock confirmation—not payment automation, courier integration or live-map tracking. P3L supplies the seller stock-review policy and synthetic preview; P3M defines stock freshness and atomic reservation requirements. Neither adds a live inventory source or trusted backend. P2B/P3B still require G1/G2/G3 approval before implementation.

## Release and dependency rules

- P2B and P3B remain blocked until named business/legal, environment/operations and security approvals are evidence-backed.
- WhatsApp Business messaging remains blocked until G1 classifies the actual business model, each product category, territory, recipient age and permitted messaging channel against current Meta policy. No workaround for prohibited business models or products is permitted.
- Real seller order acceptance remains blocked until trusted seller identity/store scope, an owner-approved inventory source, approved stock freshness/reservation policy, current pack-label/MRP verification and atomic order/audit writes are implemented and reviewed.
- Multi-store stock routing, payment, courier integration and live-map tracking remain later priorities and are not enabled by P3L/P3M.
- ACTIVE_HEALTHY is a project-health state; it is not authorization to use the project as a test or production environment.
- PRs remain draft/unmerged until the full approved product stack is reconciled, exact-head checks pass, and the owner authorizes the release.
- Validation-only PRs are evidence mirrors and must never be merged.
- No customer data, production order flow, public tracking, outbound messaging, inventory mutation or privileged backend may be enabled by documentation/preview phases.
- P3I, P3J and P3K are security/privacy design contracts, not live customer tracking, recovery or notification features. P3L is a synthetic stock-review preview, not a live seller portal.
