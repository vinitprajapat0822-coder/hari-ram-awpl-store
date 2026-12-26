# Hari Ram AWPL Store

A Next.js storefront prototype with a Liquid Glass interface and a category-wise AWPL catalogue.

## App & APK Download

- **Live web app / store:** [Open HARIRAM](https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/)
- **Android APK:** [Download the latest APK](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest/download/hari-ram-awpl-store.apk)
  - **File size:** 4,174,982 bytes (approximately 3.98 MB)
  - **SHA-256:** `2976acaf9f8fda2e330d3e8e9e50700373c22cda7db3dd33d88f88f68ada6c4b`
  - **Build / verification:** [APK run #51888757749](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/51888757749) · [Pages run #51889719229](https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/actions/runs/51889719229)

### Install on Android

1. Download the APK using the link above.
2. If Android prompts you, allow **Install unknown apps** for the browser or file manager you used.
3. Open the downloaded APK and tap **Install**.
4. Open HARIRAM.

The Android app loads the live GitHub Pages storefront. Web/UI updates published to the site are reflected in the app without rebuilding or reinstalling the APK. `app-version.json` and `AppUpdateBanner` check for version changes and surface update or refresh notices. Native APK updates may still require downloading and installing a newer APK.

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
- The seller contact destination is supplied through secure deployment configuration; no contact number or private sourcing details are published in this README.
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
