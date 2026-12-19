# Phase 3B — Supabase environment restoration checkpoint

**Checkpoint:** P3B-ENV-0  
**Date:** 19 December 2026  
**Parent:** Validated customer-status preview PR #40  
**Purpose:** Record the controlled restoration attempt and define the read-only preflight that must pass before backend implementation.

## 1. Existing project restoration

The existing Supabase project was restored in place; no new project was created.

| Property | Observed value |
|---|---|
| Project | `hari-ram-awpl-store` |
| Project ref | `arugzsebrhmkbswbrwtj` |
| Organization plan | Free |
| Region | `ap-northeast-1` |
| Postgres | 17.11 |
| Restore operation | API returned `success: true` |
| Most recent project status | `COMING_UP` |
| Health check | Unavailable: `project_not_active` |
| Development branches | None returned |
| Edge Functions | None returned |
| Migration listing | Not available during startup; connection timeout / ECONNREFUSED |

The restore request was accepted, but this is **not yet an active/healthy database**. The project must report `ACTIVE_HEALTHY` before any database query, migration or function deployment is attempted.

## 2. Billing and region facts

The connected organization reports the **Free** plan. The restore was for the existing paused project, not a newly provisioned project or paid development branch.

Supabase documents that paused Free projects do not incur compute usage while paused; active compute is usage-based on paid plans. The Free plan has included quotas and limits, so restoring does not mean unlimited capacity. Check current usage/limits in the Dashboard before accepting real traffic.

References:
- [Supabase Project Pausing and restoration](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Supabase Compute usage and billing](https://supabase.com/docs/guides/platform/manage-your-usage/compute)
- [Supabase Billing FAQ](https://supabase.com/docs/guides/platform/billing-faq)

The existing project remains in `ap-northeast-1`. This checkpoint does not approve that region for production customer data. Do not create a replacement project or move data without a separately reviewed region decision.

## 3. Read-only preflight after ACTIVE_HEALTHY

Once the project is healthy, perform these checks before any DDL:

1. Re-read project status and confirm `ACTIVE_HEALTHY`.
2. List applied migrations and reconcile with the repository migration history.
3. Inspect schemas, tables, extensions, roles, grants and existing RLS policies using read-only queries.
4. List Edge Functions and inspect their JWT requirements and source if any exist.
5. Run Supabase security, health and performance issue checks; an unavailable check is not a clean result.
6. Inspect project usage/quota and confirm the Free plan's remaining capacity.
7. Produce a baseline report and obtain review before proposing the first migration.

No schema, migration, edge function, API key, Auth setting, database row or production data is to be changed during this preflight.

## 4. Development-isolation rule

Do not apply experimental DDL directly to the restored primary database. A dedicated Supabase development branch or separate test project must be used for database implementation and synthetic-data testing.

Creating a Supabase development branch can incur compute and usage charges. Before creating one, obtain its exact organization-specific quote and the user's explicit agreement to that quoted cost. Do not infer cost approval from the instruction to restore the existing project.

## 5. P3B gates still open

Environment restoration alone does not satisfy the earlier P3B readiness gate.

| Gate | Evidence still required | State |
|---|---|---|
| G1 — Business owner | Verified seller/legal identity, authority to operate, named operational owner and support/grievance contacts | Open |
| G1 — Fulfilment/customer terms | Stock owner, final-price confirmation, delivery/service area, cancellation, returns/refunds and retention policy | Open |
| G1 — Product scope | Category-specific licences/registrations and claims review as applicable | Open |
| G2 — Environment | Project reaches ACTIVE_HEALTHY; usage, backup/restore, owner and region approved | In progress |
| G3 — Security design | Trusted seller membership source, threat model, schema/grants/RLS, API authorization and retention approved | Open |

Do not invent these values or put placeholders into a live customer workflow.

## 6. Explicit exclusions

- No SQL or migration was applied.
- No development branch was created.
- No Edge Function or API was deployed.
- No Auth users, seller memberships or policies were changed.
- No customer/order data was created, copied or read.
- No public order submission or live tracking was enabled.
- No merge or production deployment was performed.

## 7. Completion status

P3B-ENV-0 is complete as a restoration-and-preflight record. The actual P3B backend remains **blocked**, not complete.

Next safe action: wait for the platform-reported project state to become `ACTIVE_HEALTHY`, then perform the documented read-only preflight. Backend DDL and endpoint implementation can start only after G1-G3 are evidence-backed and a separately approved test environment is available.
