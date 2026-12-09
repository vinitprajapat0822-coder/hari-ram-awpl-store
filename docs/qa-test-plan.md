# Catalogue integration QA plan

Scope: Hari Ram AWPL Store on the production `main` branch.

## Automated flows

| ID | Flow | Test coverage |
|---|---|---|
| F01 | Browse catalogue | Home title, current product count, image placeholders, all category filters visible |
| F02 | Search | Exact product search, result count, clear-search action |
| F03 | Category navigation | Category filter isolation, held category empty-state |
| F04 | Standalone SKU products | Each apparel colour/size and pack size is a separate card and cart line; no variant selector |
| F05 | Cart | MRP total, SKU name and pack size, local persistence after reload |
| F06 | Price review | Conflicting MRP item is visibly flagged and cannot be added |
| F07 | Customer profile | Profile route, visible fields, accessible labels |
| F08 | Accessibility/runtime | WCAG 2.1 A/AA axe scan; browser errors and same-origin HTTP 4xx/5xx responses fail tests |
| F09 | Responsive layout | 320–1440 CSS px viewport matrix; no horizontal overflow; 2/3/4-column product grid contract |
| F10 | P2 browser resilience | Malformed JSON recovery, cross-tab localStorage rehydration and visible keyboard focus indicator |

## Edge cases

- Search empty value and clearing: F02.
- Search for a single exact SKU phrase: F02.
- Category with products vs held category: F03.
- Apparel colour/size SKUs render as separate products with no selector: F04.
- Same base product with different pack sizes (e.g. Hairdoc Oil 100 ML / 200 ML) remains separate: F04.
- Cart refresh and persisted local state: F05.
- Product requiring price review: F06.
- Direct load of profile with the checkout query parameter: F07.
- Keyboard and label semantics are checked through accessible roles/names and axe scan: F08.
- Corrupt localStorage JSON is discarded, then the customer profile can be saved into a valid versioned envelope: F10.
- An open cart tab receives the latest cart after a second tab changes the persisted store: F10.
- Keyboard-triggered focus is visible on the first tabbable profile control: F10.

## Negative cases

- Price-conflict product cannot be added to cart: F06.
- Categories held for classification review show no items as orderable: F03.
- Browser-side runtime errors and same-origin HTTP 4xx/5xx responses fail the suite: F08.
- Invalid persisted JSON or incompatible current-version state must not crash the storefront: F10.

## Manual checks still required

- Test on physical Android Chrome and iOS Safari; verify safe areas, dynamic viewport and soft-keyboard behavior.
- Complete keyboard-only walkthrough and 200% zoom/reflow review.
- Complete TalkBack and VoiceOver screen-reader walkthroughs.
- Confirm WhatsApp opens the intended adult/authorised business contact before any live use.
- Confirm real-world stock, pack label and current MRP before accepting any order.
- Review privacy notice, data retention and consent around locally stored customer name, phone and address.
- Verify product-image use permissions independently of product/image matching.
- Review held or incomplete source categories with appropriate adult/authorised business and compliance support.

## Release gate

Do not merge or deploy until typecheck, lint, production build, Playwright, accessibility and mobile/desktop Lighthouse thresholds are green. Production deployment must follow the reviewed pull request and owner approval for any business-facing disclosures or workflows.
