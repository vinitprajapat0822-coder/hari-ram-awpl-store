# Responsive UI/UX implementation status

**Project:** Hari Ram AWPL Store  
**Release baseline:** Next.js 16 / React 19 migration merged to `main` at `5ac9c3a1092dcef65c3cd65b7ba619f1655be125`.  
**Implementation branch:** `feat/responsive-experience-v2`  
**Status:** Responsive implementation integrated with the Next.js 16 baseline; combined CI and deployment validation required before production.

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

## Responsive behavior contract

- The document reflows to the available viewport; the website is not locked to one fixed aspect ratio.
- Product artwork remains square while product-grid columns adapt to available width.
- Product grids use two columns below 600px, three columns from 600px through 1023px, and four columns from 1024px.
- Desktop navigation appears at 900px; the mobile dock remains available below that width.
- Mobile inputs use a 16px font size to avoid automatic browser zoom.
- Safe-area insets, dynamic viewport units, reduced-motion and forced-colors are supported.

## Verified predecessor-run evidence

The responsive branch's pre-integration mobile Lighthouse run recorded Performance 95, Accessibility 100, Best Practices 100 and SEO 100, with CLS 0 and LCP about 1.95s. The Next.js 16 migration branch's separate mobile audit recorded Performance 98, CLS 0 and LCP about 1.65s; its TypeScript, ESLint, production export and 30 Playwright tests passed.

Those are separate predecessor runs, not a substitute for the combined branch run. The current workflow re-checks all four categories on both mobile and desktop before merge.

## Deliberate scope boundaries

- This remains a catalogue and WhatsApp-enquiry storefront. It does not claim that an enquiry is a paid or accepted order.
- No payment gateway, inventory backend, order database or seller admin panel has been added.
- Product pricing remains listed MRP only; no DP/SP values or unsupported product claims are introduced.
- Seller identity, seller authorisation, fulfilment, returns/refunds, privacy retention, contact ownership and product-image usage permissions still require owner verification.
- No claim of 100% compatibility with every device/browser can be made from emulated Chromium viewports alone. Physical Android/iOS checks remain outstanding.

## Release validation

1. TypeScript and ESLint.
2. Production build and static export/basePath checks.
3. Catalogue and product-image audit.
4. Complete Playwright + axe suite.
5. Lighthouse mobile and desktop thresholds: Performance ≥90; Accessibility, Best Practices and SEO ≥95.
6. GitHub Pages deployment success and live URL smoke checks.
7. Physical-device checks on Android and iOS, plus keyboard and 200% zoom review.

## Traceability

| Requirement | Implementation | Test |
|---|---|---|
| P0 runtime and static export | Next.js 16 / React 19 | Typecheck, lint, build and export |
| P1 responsive layout | Responsive CSS, navbar, cart | Responsive viewport matrix |
| P1 discovery | Catalogue sort and Hindi suggestions | Sorting and language tests |
| P1 accessibility | Focus, reduced motion, touch layout | axe + Lighthouse |
| P1 performance/SEO | Static routes and Lighthouse gates | Mobile + desktop Lighthouse |
