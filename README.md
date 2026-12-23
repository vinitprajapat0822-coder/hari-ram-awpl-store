# Hari Ram AWPL Store

A Next.js storefront prototype with a Liquid Glass interface and a category-wise AWPL catalogue.

## Catalogue

- 15 category filters arranged in the same order as the official AWPL product navigation.
- 147 verified consumer-product records are currently in the public catalogue.
- The official category selector showed 374 entries on 6 November 2026. These are selector counters, not confirmed unique product-card totals.
- MRP only. DP and SP are not stored or displayed.
- Pack sizes, apparel colours/sizes and cosmetic shades remain separate records when the official listing exposes separate SKUs.
- All 147 product records have image URLs. The store owner manually checked every product image against its product, variant and pack on 10 November 2026; all 147 image records are marked `VERIFIED`.
- Image-match verification is separate from image-use permissions. Records with MRP conflicts or incomplete product-label data remain blocked from cart.
- Wellness, Wellroot, Agriculture and Veterinary product listings are withheld from the public order flow. Baby nutrition and supplement-like products are not orderable.
- Category-selector counts are kept separate from actual captured product-card rows. Missing products are not fabricated to match a counter.

The public catalogue is limited to source-matched consumer-product rows. It is not represented as a complete copy of all 374 selector entries. See [catalogue integration notes](docs/catalogue-integration.md) and [QA plan](docs/qa-test-plan.md).

## Store flows

- Public catalogue browsing; customer login and registration at `/login/`.
- Supabase email/password authentication, Google OAuth, and password reset (requires the setup in [customer authentication setup](docs/customer-auth-setup.md)).
- Search and category filtering, plus dedicated static landing pages for all 15 catalogue categories.
- Category-specific product grids with explicit held-for-review states; selector counters are not presented as captured product totals.
- Static sitemap and robots metadata for public catalogue discovery.
- SKU-specific cart with MRP totals.
- Local customer profile.
- Bilingual WhatsApp order request with selected products, pack sizes, MRP total and an order reference code.
- The seller WhatsApp destination is injected at build time from `NEXT_PUBLIC_SELLER_WHATSAPP_NUMBER`; never commit a contact number to source or documentation.
- Cart migration from the previous persisted store version.

Stock, current pack-label MRP and delivery must be confirmed before an order is accepted. The prototype does not process payments or confirm inventory.

## Deployment (GitHub Pages only)

This project is configured for GitHub Pages static hosting. Push the reviewed production branch `main` to trigger `.github/workflows/deploy-pages.yml`.

Live URL: https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/ (available after the Pages workflow succeeds).

No Vercel service or account is used.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

GitHub Actions runs the same quality gates on catalogue branch pushes and pull requests targeting `main`.
