# Phase 2 — Store routing implementation ledger

**Scope:** verified nearest eligible store foundation  
**Status:** implementation foundation CI-validated on 19 December 2026; live activation remains owner-blocked  
**Branch:** `catalogue/phase-2-store-routing`  
**Parent:** Phase 2B readiness draft PR #35

## Implemented in this slice

- A pure TypeScript eligibility engine calculates great-circle distance and ranks eligible locations.
- Eligibility requires an active store, valid coordinates, current opening-hours match in the store's own IANA time zone, explicit order-accepting capacity, a fresh stock snapshot, sufficient quantity of every cart line, and owner-configured delivery-distance and stock-freshness limits.
- Repeated lines for the same product ID are aggregated before stock validation, preventing duplicate cart lines from reusing the same available quantity.
- Invalid current timestamps, invalid IANA time zones and malformed opening windows return distinct ineligibility reasons.
- Eligible-store ties are deterministic by store ID after distance ordering.
- The engine excludes stores that fail any of those conditions; nearest distance is not allowed to override missing stock or closed/capacity states.
- The public static registry is intentionally empty until the owner supplies verified branch records.
- The operational routing policy is intentionally `null` until the owner approves the maximum stock age and delivery-radius policy.
- A bilingual `/stores/` page explains the current state and is linked from the site footer.
- Browser geolocation is requested only inside an explicit click handler, after the directory and policy are configured. The current empty registry disables the button, so no coordinates are requested or transmitted.
- No third-party map or geocoding service has been selected. Manual address search, live maps and delivery quotes remain disabled pending provider approval.

## Validation coverage added

- Complete requested-cart stock check.
- Exclusion of nearer stores missing one requested product.
- Opening-hours and IANA time-zone evaluation.
- Stock freshness, order-capacity and delivery-distance gates.
- Invalid location, request, policy, current timestamp, time-zone and opening-hours rejection.
- Duplicate cart SKU aggregation and safe-integer quantity overflow rejection.
- Stable distance ordering for equal-distance stores.
- Public route renders its truthful not-configured state in English and Hindi.
- Location permission is not requested while verified store data is absent (button disabled).

## Latest validation evidence — 19 December 2026

Exact source/test head `4c3fa3b85710729cff12d697c0969bc3a393ac8d` passed GitHub Actions run [#50444573857](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/50444573857).

- TypeScript, ESLint, production build and static export/basePath checks passed.
- Product image HTTP/MIME audit: 147 unique image URLs checked; 0 failures.
- Playwright: **67 passed**; browser console errors: 0; HTTP response errors: 0.
- Mobile Lighthouse: Performance median **98** across 3 samples (96/98/98); Accessibility 100, Best Practices 100, SEO 100; CLS 0; LCP 1,802 ms.
- Desktop Lighthouse: Performance 93, Accessibility 96, Best Practices 100, SEO 100; CLS 0; LCP 1,705 ms.
- The commit updating this ledger is documentation-only; no routing code or tests changed after the validated source/test head.

## Explicit exclusions

- No store address, coordinates, stock quantity, opening hours, delivery capacity or service-radius value has been invented.
- No live inventory feed, maps/geocoding, customer location persistence or location upload exists.
- No Supabase schema, API, order write, payment, WhatsApp Cloud API or delivery-provider integration is added.
- No production deployment or PR merge is performed.

## Owner inputs required to activate live routing

1. Verified list of branches and their public address/coordinates.
2. Authoritative inventory source and the owner-approved stock freshness threshold.
3. Opening hours and time zone for each branch.
4. Actual capacity/accepting-orders signal and owner-approved service radius.
5. Legal/privacy approval of location use and, if needed, a selected map/geocoding provider.
6. Owner confirmation that the identified Supabase `hari-ram-awpl-store` project is intended for development/testing and approval of its region, billing and restoration. The connected project currently reports `INACTIVE`; no database changes have been made.
