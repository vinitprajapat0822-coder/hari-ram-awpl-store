# Phase 3B — Supabase active-state preflight checkpoint

**Checkpoint:** P3B-ENV-1  
**Date:** 19 December 2026  
**Parent:** PR #40 — customer-status preview  
**Supersedes for current environment status:** P3B-ENV-0 in `phase-3b-supabase-restore-checkpoint.md`

This addendum records the later healthy-state observation. P3B-ENV-0 remains an accurate historical record of the earlier startup state (`COMING_UP`); this document records the subsequent preflight after activation.

## 1. Current project state

The existing Supabase project was restored in place. A later project-status check confirms:

| Property | Observed value |
|---|---|
| Project | `hari-ram-awpl-store` |
| Project ref | `arugzsebrhmkbswbrwtj` |
| Organization plan | Free |
| Region | `ap-northeast-1` |
| Postgres | 17.11 |
| Earlier startup state | `COMING_UP` |
| Current verified state | `ACTIVE_HEALTHY` |

The original restore response (`success: true`) only confirmed acceptance of the restore request. The later `ACTIVE_HEALTHY` status is the separate verification that the project has become healthy.

The current state does not approve the region, backup/recovery posture, operational ownership, legal basis, or use of this project for real customer data.

## 2. Read-only preflight

All database inspection below was performed after the healthy status was confirmed. Only catalog and advisor metadata were queried; no customer/order rows were read.

| Check | Observed result |
|---|---|
| Applied Supabase migrations | Empty list returned |
| Development branches | None |
| Supabase Edge Functions | None |
| Health issue check | Complete |
| Performance issue check | Complete |
| Security issue check | Complete, with warnings below |
| Performance advisor | No lints |
| Health advisor | No lints |
| Application tables/views in `public` | 0 |
| RLS policies in `public` | 0 |
| Public application schema | No app tables, views, or RLS policies found |

Supabase platform schemas observed were `auth`, `extensions`, `graphql`, `graphql_public`, `public`, `realtime`, `storage`, and `vault`. These managed schemas were not modified.

An empty migration listing is not by itself proof that no manual SQL was ever executed. It means the Supabase migration-list endpoint returned no recorded migration entries. Repository migration-history reconciliation remains a required step before implementation.

## 3. Security advisor finding: `public.rls_auto_enable()`

The security advisor reports two warnings against the existing function:

- Anonymous role can execute a `SECURITY DEFINER` function.
- Authenticated role can execute a `SECURITY DEFINER` function.

Catalog inspection found:

- Function owner: `postgres`.
- Function setting: `search_path = pg_catalog`.
- Function security mode: `SECURITY DEFINER`.
- Its observed role grants include `PUBLIC`, `anon`, `authenticated`, and `service_role` EXECUTE.
- It is attached to the enabled event trigger `ensure_rls` for `ddl_command_end`.
- Its observed purpose is to enable RLS on newly created tables in `public`.

This is a real advisor finding that needs review. Current evidence does not establish an exploitable application endpoint. The function is an event-trigger function attached to a platform-level DDL event trigger. Do not drop, replace, or modify the platform-managed event trigger or function as part of this baseline review. Have the platform/security owner confirm the intended managed behavior and decide whether the grants should be hardened in an isolated test environment.

No function, ACL, event trigger, role, schema, table, or RLS policy was changed.

## 4. Isolated test environment and cost

No development branch was created.

The Supabase cost estimator returned a branch compute amount of `0.01344` per hour. The returned response did not specify a currency/unit label; confirm the exact currency and billing interpretation in the Dashboard before authorizing any branch. No cost approval has been given and no branch creation was attempted.

A dedicated development branch or separate test project is required for synthetic-data schema, RLS, and Edge Function validation. Any creation action must be explicitly approved after the exact cost is confirmed.

## 5. Remaining readiness gates

| Gate | Remaining evidence | State |
|---|---|---|
| G1 — Business ownership | Verified seller/legal identity, operating authority, named operational owner, support and grievance contacts | Open |
| G1 — Fulfilment and customer terms | Stock owner, price confirmation, service area, cancellation, returns/refunds and data-retention policy | Open |
| G1 — Product scope | Applicable product-category licences/registrations and claims review | Open |
| G2 — Environment | Healthy state confirmed; Free-plan usage/quota, region approval, backup/recovery and responsible operator still require review | Partially complete |
| G3 — Security | Threat model, trusted seller-membership source, schema/grants/RLS, endpoint authorization and retention design approved | Open |
| G3 — Advisor finding | Platform/security owner review of `rls_auto_enable()` warnings | Open |

A seller role must come from a trusted server-controlled membership source. A client-editable profile or user metadata value must never grant seller authorization.

## 6. What was not done

- No application DDL or migration was applied.
- No development branch or replacement project was created.
- No Edge Function, endpoint, or production API was deployed.
- No Auth user, seller membership, policy, or grant was changed.
- No customer/order row was read, copied, created, or modified.
- No live order submission or tracking was enabled.
- No PR was merged and no production deployment was performed.

## 7. Completion status and next dependency

**P3B-ENV-1 is complete as a healthy-state, read-only preflight checkpoint.**

**P3B backend implementation is still blocked and is not complete.** G1 and G3 remain open; G2 is partially complete. P3C and P3D previews do not substitute for a real order API. Do not start a successor phase that depends on live seller/customer persistence until these prerequisites are evidence-backed.

Next safe action: close G1 and G3 with verified evidence, review region and backup/recovery plus Free-plan capacity, and obtain explicit cost approval for an isolated development environment. Then create and validate the first migration and authorization model in that isolated environment before any production rollout.
