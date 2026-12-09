# Responsive UI/UX implementation status

**Project:** Hari Ram AWPL Store  
**Release baseline:** Next.js 16 / React 19 migration merged to main at `2135213fff85939168f3c454c8fcfc2bedb45093`.  
**Status:** P0/P1 responsive release is integrated. P2 browser-resilience regression coverage is implemented; physical-device and business-owner checks remain open.

## Delivered changes

| Priority | Change | Acceptance evidence |
|---|---|---|
| P0 | Move the store to the supported Next.js 16 / React 19 runtime and resolve the CSS parser selector issue | PR #27 CI |
| P0 | Keep GitHub Pages static export, basePath and 15 category routes intact | Production-export checks |
| P1 | Fluid layout, viewport-aware typography, safe-area support, responsive cards and grids | Responsive Playwright tests |
| P1 | Mobile/tablet/desktop navigation and tablet cart layout | Viewport matrix |
| P1 | Bilingual product sorting (recommended, name A–Z, listed MRP low-to-high and high-to-low) | Sorting Playwright test |
| P1 | Keep catalogue product eligibility, listed MRP rules, WhatsApp enquiry workflow and held categories intact | Existing catalogue regression tests |
| P1 | Respect reduced-motion and forced-colors browser preferences | CSS and accessibility tests |
| P1 | Test widths 320, 360, 375, 390, 430, 600, 768, 900, 1024, 1280 and 1440 CSS px | Responsive Playwright matrix |
| P1 | Enforce Lighthouse thresholds on mobile and desktop | Performance 90+, Accessibility/Best Practices/SEO 95+ |
| P2 | Recover safely from malformed current-version localStorage state | Malformed-storage Playwright regression |
| P2 | Keep already-open tabs synchronized when cart/profile state changes in another tab | Cross-tab storage-event Playwright regression |
| P2 | Verify that keyboard navigation receives a visible focus indicator | Keyboard focus Playwright smoke test |

## Responsive behavior contract

- The document reflows to the available viewport; the website is not locked to one fixed aspect ratio.
- Product artwork remains square while product-grid columns adapt to available width.
- Product grids use two columns below 600px, three columns from 600px through 1023px, and four columns from 1024px.
- Desktop navigation appears at 900px; the mobile dock remains available below that width.
- Mobile inputs use a 16px font size to avoid automatic browser zoom.
- Safe-area insets, dynamic viewport units, reduced-motion and forced-colors are supported.

## Verified release evidence

The production baseline at commit `2135213fff85939168f3c454c8fcfc2bedb45093` passed TypeScript, ESLint, production build, static export/basePath checks, catalogue and image URL audits, Playwright + axe, and mobile/desktop Lighthouse thresholds. Its GitHub Pages build and deploy jobs both completed successfully.

## Remaining human verification

- Physical Android Chrome and iOS Safari checks, including safe areas, soft keyboards, browser navigation and device-specific rendering.
- Complete keyboard-only traversal, 200% zoom/reflow and full TalkBack/VoiceOver testing.
- Confirm the WhatsApp contact is owned and controlled by the intended seller.
- Confirm seller identity, authorisation, fulfilment, current product labels/prices, returns/refunds, grievance route, privacy/data-retention terms and image/brand usage permissions.

These checks require a physical device or the responsible business owner. They are deliberately not represented as complete through emulated Chromium or CI.

## Deliberate product boundaries

- This remains a catalogue and WhatsApp-enquiry storefront. It does not claim that an enquiry is a paid or accepted order.
- No payment gateway, inventory backend, order database or seller admin panel has been added.
- Product pricing remains listed MRP only; no DP/SP values or unsupported product claims are introduced.
- No claim of 100% compatibility with every device/browser or legal/business readiness is made from automated tests.

## Release validation

1. TypeScript and ESLint.
2. Production build and static export/basePath checks.
3. Catalogue and product-image audit.
4. Complete Playwright + axe suite, including P2 storage and keyboard regressions.
5. Lighthouse mobile and desktop thresholds: Performance ≥90; Accessibility, Best Practices and SEO ≥95.
6. GitHub Pages deployment success.
7. Human physical-device and owner-verification checklist above.

## Traceability

| Requirement | Implementation | Test |
|---|---|---|
| P0 runtime and static export | Next.js 16 / React 19 | Typecheck, lint, build and export |
| P1 responsive layout | Responsive CSS, navbar, cart | Responsive viewport matrix |
| P1 discovery | Catalogue sort and Hindi suggestions | Sorting and language tests |
| P1 accessibility | Focus, reduced motion, touch layout | axe + Lighthouse + keyboard focus smoke test |
| P1 performance/SEO | Static routes and Lighthouse | Mobile + desktop Lighthouse |
| P2 state resilience | Storage-envelope validation and storage-event rehydration | Malformed JSON + multi-tab E2E |
