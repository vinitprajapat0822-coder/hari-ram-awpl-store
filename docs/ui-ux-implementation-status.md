# Responsive UI/UX implementation status

**Project:** Hari Ram AWPL Store  
**Source branch:** main  
**Source revision:** 84bab00f52eef62a6f2927120763e83ecc0ba871  
**Implementation branch:** feat/responsive-experience-v2  
**Status:** In progress — review and CI evidence required before merge.

## Outcome

Make the existing storefront fluid across narrow phones, tablets, laptops and wide desktop displays without fixing the whole website to a single aspect ratio or replacing the verified product catalogue and enquiry rules.

## Implemented in this change set

| ID | Change | Acceptance evidence |
|---|---|---|
| P-01 | Add a final responsive CSS layer using fluid type, viewport-safe heights, flexible containers and safe-area variables | Responsive Playwright matrix |
| P-02 | Move desktop navigation breakpoint to 900px so intermediate tablet widths retain the mobile dock | Route/viewport tests and visual review |
| P-03 | Move cart summary to a wider breakpoint so 768px tablets do not force a 290px summary beside a cramped cart | Responsive route matrix |
| P-04 | Add bilingual catalogue sorting: recommended, name A–Z, MRP low-to-high and MRP high-to-low | Sorting Playwright test |
| P-05 | Localize product suggestion names in Hindi mode | Manual language QA |
| P-06 | Add automated layout checks at 320, 360, 375, 390, 430, 600, 768, 900, 1024, 1280 and 1440 CSS px | Playwright |
| P-07 | Keep off-screen content visibility optimization enabled on phones and use a 10px visual-anchor tolerance for the existing language-switch test | Playwright |

## Responsive behavior contract

- The page width follows the available viewport; no fixed global page aspect ratio is applied.
- Product media preserves a square image box while the number of grid columns responds to available width.
- Product grids use two columns below 600px, three columns from 600px through 1023px, and four columns from 1024px.
- The desktop navigation appears from 900px; the mobile dock remains available below that breakpoint.
- Form controls use a 16px mobile font size to avoid iOS input auto-zoom.
- Reduced-motion and forced-colors preferences remain respected.
- Safe-area variables are available for modern edge-to-edge mobile displays.

## Not included / release blockers

- No claim of a 90/95/100 Lighthouse score is made until Lighthouse runs against the changed commit and its report is inspected.
- No claim of 100% compatibility with every browser, screen, TV, or operating system is made; physical-device coverage remains required.
- No payment gateway, live stock service, seller order backend, seller admin panel, DP/SP pricing or legal/business identity is added.
- Seller identity, AWPL authorisation, WhatsApp contact ownership, image usage rights, delivery, refunds and privacy handling still require owner verification.
- Tailwind v4 and Next.js/React major upgrades are intentionally kept separate from this responsive/UI patch. Open PR #27 has a failed Playwright step and is not merged into this branch.

## Validation required

1. npm run typecheck
2. npm run lint
3. npm run build
4. npm run test:e2e
5. Review Lighthouse mobile report and confirm the measured performance score.
6. Perform physical Android and iOS checks at minimum 320px, 360px, 390px and tablet widths.
7. Check keyboard-only navigation, screen reader landmarks, zoom at 200%, reduced-motion, dark-mode contrast and touch target sizes.

## Traceability

| Requirement | Component | Work | Test |
|---|---|---|---|
| P-01 | Responsive stylesheet | W-01 | T-01 |
| P-02 | Navbar | W-02 | T-02 |
| P-03 | Cart layout | W-03 | T-02 |
| P-04 | Catalogue discovery | W-04 | T-03 |
| P-05 | Search suggestions | W-04 | T-03 |
| P-06 | QA coverage | W-05 | T-01, T-02, T-03 |
