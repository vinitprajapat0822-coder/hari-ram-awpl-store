# QA findings

## Current automated coverage

The catalogue uses standalone SKU records: pack sizes and apparel size/colour combinations are separate product cards and separate cart lines.

- Home: category catalogue, search, result counts and empty state.
- Cart: standalone product identity, pack-size display, quantity controls and persisted cart.
- Profile: labelled customer fields and checkout return flow.
- Navigation: mobile bottom dock with Explore, Cart and Profile routes.
- Accessibility: axe scan against WCAG 2.1 A/AA tags on home, cart, profile, login, reset-password, product and category routes.
- Runtime: Playwright captures browser console errors, uncaught page errors and same-origin HTTP 4xx/5xx responses.
- Responsive: viewport matrix across 320–1440 CSS px, route overflow checks, adaptive product-grid columns and category-scroll regression.
- P2 resilience: malformed persisted JSON recovery, cross-tab cart rehydration through the browser storage event, and keyboard-visible focus indicator smoke test.

## Previously fixed defects

- **QAF-001 — Profile static-render boundary (fixed):** Profile client content is wrapped in Suspense for useSearchParams().
- **QAF-002 — Product image lint path (fixed):** Next.js Image is used for remote product imagery.
- **QAF-003 — Unassociated profile labels (fixed):** Form labels are linked to stable input IDs.
- **QAF-004 — Cart line identity (fixed):** Cart line identity is the individual SKU product ID; variant selectors are not used.
- **QAF-005 — MRP conflict orderability (fixed):** Products with unresolved MRP remain visible for review but cannot be added to cart.
- **QAF-006 — Hairdoc pack-size locator (fixed):** The E2E locator uses exact matching so HAIRDOC OIL cannot also match HAIRDOC OIL 200 ML.
- **QAF-007 — Cross-tab persisted state (covered):** Store hydration listens for changes to its own localStorage key in other tabs and safely rehydrates.
- **QAF-008 — Malformed persisted JSON (covered):** Invalid or incompatible current-version envelopes are cleared and the store returns to a usable empty state.

## Manual verification still required

Automated Chromium tests do not replace physical-device checks. The following remain open until a human performs and records them:

- Physical Android Chrome and iOS Safari checks, including dynamic viewport, safe-area, browser back/forward and soft-keyboard behavior.
- Full keyboard-only walkthrough, including every menu, search suggestion, modal/overlay and checkout preparation step; 200% zoom/reflow review.
- Screen-reader walkthrough with TalkBack and VoiceOver.
- Confirm the configured WhatsApp destination is controlled by the intended adult/authorised business owner before publishing or using it.
- Confirm live stock, pack label and current MRP before any seller accepts an enquiry.
- Owner/legal review of seller identity, permissions, fulfilment, returns/refunds, grievance process, privacy/retention and product-category requirements.

These are not marked complete by CI. No claim of universal device/browser compatibility or legal/business readiness is made.
