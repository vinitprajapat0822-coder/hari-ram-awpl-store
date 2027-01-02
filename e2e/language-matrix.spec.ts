import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";
import { en } from "../src/i18n/en";
import { hi } from "../src/i18n/hi";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";
const routes = [
  "/",
  "/#catalogue",
  "/cart",
  "/login",
  "/profile",
  "/wishlist",
  "/reset-password",
  "/product/" + PRODUCT_ID + "/",
];

type RouteResult = {
  route: string;
  english: string;
  hindi: string;
  htmlLang: string;
  noReload: string;
  scroll: string;
  cart: string;
  console: string;
};

function removeAllowedBrands(value: string) {
  return value
    // Store-brand text is intentionally locale-invariant, not untranslated UI copy.
    .replace(/HariRam Prajapat AWPL Store|HariRam AWPL Hub|HR Wellness/gi, "")
    .replace(/SNISS|Jeeveda|AWPL|HARI RAM/gi, "")
    // Product IDs are technical catalogue identifiers, not customer-facing copy.
    .replace(/\bawpl-[a-z0-9]+(?:-[a-z0-9]+)*\b/gi, "")
    .replace(/₹/g, "")
    .trim();
}

function visibleEnglishLeaks(bodyText: string) {
  const visibleText = removeAllowedBrands(bodyText).toLocaleLowerCase();
  return Object.entries(en).flatMap(([key, english]) => {
    const hindi = hi[key as keyof typeof hi];
    if (!english || english.length < 4 || english === hindi) return [];
    const candidate = removeAllowedBrands(english).toLocaleLowerCase();
    if (candidate.length < 4) return [];
    const wholeWord = /^[a-z]+$/i.test(candidate)
      ? new RegExp("\\b" + candidate + "\\b", "i").test(visibleText)
      : visibleText.includes(candidate);
    return wholeWord ? [english] : [];
  });
}

async function storedCartCount(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem("hari-ram-awpl-store");
    if (!raw) return 0;
    try {
      const state = JSON.parse(raw)?.state;
      return (state?.cart ?? []).reduce((sum: number, item: { quantity?: number }) => sum + Number(item.quantity || 0), 0);
    } catch {
      return -1;
    }
  });
}

test("route × language matrix: Hindi copy, html lang, SPA toggle, scroll, cart and console", async ({ page }) => {
  test.setTimeout(60000);
  await seedCustomerSession(page);
  await page.setViewportSize({ width: 390, height: 640 });
  await page.addInitScript(() => {
    try { localStorage.setItem("lang", "en"); } catch { /* The page can still start in English. */ }
  });

  const browserErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));

  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const addToCart = page.getByRole("button", { name: "Add to cart", exact: true });
  await expect(addToCart).toBeEnabled();
  await addToCart.click();
  await expect.poll(() => storedCartCount(page)).toBe(1);

  const results: RouteResult[] = [];
  for (const route of routes) {
    browserErrors.length = 0;
    await page.goto(APP + route);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // The login page asynchronously swaps to the signed-in account card when
    // the seeded Supabase session resolves; wait for that final layout first.
    if (route === "/login") {
      await expect(page.getByText("phase9-user@example.test", { exact: true })).toBeVisible();
    }
    if (route === "/wishlist") {
      // Wait for the seeded session to unlock the protected route before
      // measuring language-switch scroll preservation against its final main landmark.
      await expect(page.getByRole("heading", { name: "Wishlist", exact: true })).toBeVisible();
    }
    if (route === "/cart") {
      await expect(page.getByText("ASCLEPIUS WOMEN SAREE CRAPE", { exact: false }).first()).toBeVisible();
    }
    if (route === "/profile") {
      await expect(page.getByRole("heading", { name: "Your Details", exact: true })).toBeVisible();
      await expect(page.locator("#profile-address")).toBeVisible();
    }
    // Let persisted route state, font swaps and images in the active viewport settle before recording scrollY.
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = Array.from(document.images).filter((image) => {
        const rect = image.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < window.innerHeight;
      });
      await Promise.all(images.map((image) => new Promise<void>((resolve) => {
        const finish = () => {
          image.removeEventListener("load", finish);
          image.removeEventListener("error", finish);
          void image.decode().catch(() => undefined).finally(resolve);
        };
        if (image.complete) finish();
        else {
          image.addEventListener("load", finish, { once: true });
          image.addEventListener("error", finish, { once: true });
        }
      })));
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    const languageSwitcher = page.getByRole("banner").locator(".minimal-glass-language");
    await expect(languageSwitcher).toBeVisible();
    const enButton = languageSwitcher.locator("button").nth(0);
    const hiButton = languageSwitcher.locator("button").nth(1);

    const startingUrl = page.url();
    const startingCartCount = await storedCartCount(page);
    const startPosition = await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const target = Math.min(500, max);
      window.scrollTo({ left: 0, top: target, behavior: "instant" });
      // Measure the actual route content, excluding fixed chrome.
      const anchor = document.querySelector<HTMLElement>("main") ?? document.body;
      anchor.setAttribute("data-language-scroll-anchor", "true");
      return {
        anchorTop: Math.round(anchor.getBoundingClientRect().top),
        scrollY: Math.round(window.scrollY),
        scrollable: max > 50,
      };
    });
    const readAnchorTop = () => page.locator("[data-language-scroll-anchor='true']").evaluate(
      (element) => Math.round(element.getBoundingClientRect().top)
    );
    const readScrollY = () => page.evaluate(() => Math.round(window.scrollY));
    const waitForLanguageAnchor = async (language: "hi" | "en") => {
      let latest: Record<string, number | string | null> | null = null;
      try {
        await expect.poll(async () => {
          latest = await page.evaluate((targetTop) => {
            const anchor = document.querySelector<HTMLElement>("[data-language-scroll-anchor='true']");
            const root = document.documentElement;
            const scroller = document.scrollingElement ?? root;
            return {
              anchorTop: Math.round(anchor?.getBoundingClientRect().top ?? 0),
              scrollY: Math.round(window.scrollY),
              scrollTop: Math.round(scroller.scrollTop),
              targetTop,
              delta: Math.round((anchor?.getBoundingClientRect().top ?? 0) - targetTop),
              documentHeight: root.scrollHeight,
              bodyHeight: document.body.scrollHeight,
              rootMinHeight: root.style.minHeight,
              bodyMinHeight: document.body.style.minHeight,
              rootOverflowAnchor: root.style.overflowAnchor,
              bodyOverflowAnchor: document.body.style.overflowAnchor,
              scrollBehavior: root.style.scrollBehavior,
            };
          }, startPosition.anchorTop);
          return Math.abs(Number(latest.delta ?? 0));
        }, { timeout: 5000 }).toBeLessThanOrEqual(32);
      } catch (error) {
        console.log("LANGUAGE_SCROLL_DIAGNOSTIC=" + JSON.stringify({
          route,
          language,
          startPosition,
          latest,
        }));
        throw error;
      }
    };
    const documentTimeOrigin = await page.evaluate(() => performance.timeOrigin);

    // Programmatic activation avoids Playwright auto-scrolling the off-screen
    // navbar control into view before the language-switch behavior is measured.
    await hiButton.evaluate((button) => (button as HTMLButtonElement).click());
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.locator("html")).toHaveAttribute("data-language-scroll-restoring", "true");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await expect(page.locator("html")).not.toHaveAttribute("data-language-scroll-restoring", "true", { timeout: 10000 });
    const leaks = visibleEnglishLeaks(await page.locator("body").innerText());
    if (leaks.includes("Apparels")) {
      const leakNodes = await page.locator("body").evaluate((body) => {
        const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        const matches: Array<{ text: string; tag: string; className: string; html: string }> = [];
        let node = walker.nextNode();
        while (node) {
          const nodeText = node.textContent?.trim() ?? "";
          if (/\bapparels\b/i.test(nodeText)) {
            const element = node.parentElement;
            if (element) matches.push({
              text: nodeText,
              tag: element.tagName,
              className: typeof element.className === "string" ? element.className : "",
              html: element.outerHTML.slice(0, 500),
            });
          }
          node = walker.nextNode();
        }
        return matches;
      });
      console.log("APPARELS_VISIBLE_TEXT_NODES=" + JSON.stringify(leakNodes));
    }
    if (startPosition.scrollable) await waitForLanguageAnchor("hi");
    const hiBody = await page.locator("body").innerText();
    const afterHindiAnchorTop = startPosition.scrollable ? await readAnchorTop() : 0;
    const afterHindiScrollY = await readScrollY();
    const hindiUrl = page.url();
    const hindiCartCount = await storedCartCount(page);
    const hindiTimeOrigin = await page.evaluate(() => performance.timeOrigin);

    await enButton.evaluate((button) => (button as HTMLButtonElement).click());
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-language-scroll-restoring", "true");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await expect(page.locator("html")).not.toHaveAttribute("data-language-scroll-restoring", "true", { timeout: 10000 });
    if (startPosition.scrollable) await waitForLanguageAnchor("en");
    const afterEnglishAnchorTop = startPosition.scrollable ? await readAnchorTop() : 0;
    const afterEnglishScrollY = await readScrollY();
    const englishCartCount = await storedCartCount(page);
    const endUrl = page.url();

    const englishTimeOrigin = await page.evaluate(() => performance.timeOrigin);
    const noReload = documentTimeOrigin === hindiTimeOrigin && hindiTimeOrigin === englishTimeOrigin;
    const scrollPreserved = startPosition.scrollable
      ? Math.abs(afterHindiAnchorTop - startPosition.anchorTop) <= 32 && Math.abs(afterEnglishAnchorTop - startPosition.anchorTop) <= 32
      : Math.abs(afterHindiScrollY - startPosition.scrollY) <= 1 && Math.abs(afterEnglishScrollY - startPosition.scrollY) <= 1;
    const cartPreserved = startingCartCount === 1 && hindiCartCount === startingCartCount && englishCartCount === startingCartCount;
    const routePreserved = startingUrl === hindiUrl && hindiUrl === endUrl;
    const consoleClear = browserErrors.length === 0;
    const result: RouteResult = {
      route,
      english: leaks.length === 0 ? "PASS" : "FAIL: " + leaks.slice(0, 8).join(" | "),
      hindi: leaks.length === 0 ? "PASS" : "FAIL",
      htmlLang: "PASS",
      noReload: noReload && routePreserved ? "PASS" : "FAIL",
      scroll: scrollPreserved ? "PASS" : "FAIL " + startPosition.anchorTop + "→" + afterHindiAnchorTop + "→" + afterEnglishAnchorTop,
      cart: cartPreserved ? "PASS" : "FAIL " + startingCartCount + "/" + hindiCartCount + "/" + englishCartCount,
      console: consoleClear ? "PASS" : "FAIL: " + browserErrors.join(" | "),
    };
    results.push(result);
    console.log("LANGUAGE_ROUTE_RESULT=" + JSON.stringify(result));
  }

  console.log("LANGUAGE_ROUTE_MATRIX=" + JSON.stringify(results, null, 2));
  const failed = results.filter((row) =>
    row.english !== "PASS" ||
    row.hindi !== "PASS" ||
    row.htmlLang !== "PASS" ||
    row.noReload !== "PASS" ||
    row.scroll !== "PASS" ||
    row.cart !== "PASS" ||
    row.console !== "PASS"
  );
  expect(failed, "Actual route × language verification failures: " + JSON.stringify(failed, null, 2)).toEqual([]);
});
