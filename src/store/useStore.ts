"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/data/products";
import { formatPrice, type PriceLocale } from "@/lib/utils";

export type CartItem = { product: Product; quantity: number };
export type UserDetails = { name: string; phone: string; address: string };

type StoreState = {
  cart: CartItem[];
  user: UserDetails;
  wishlistIds: string[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setUser: (user: UserDetails) => void;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  getCartTotal: () => number;
  getCartCount: () => number;
};

const MAX_CART_QUANTITY = 99;
const emptyUser: UserDetails = { name: "", phone: "", address: "" };

function isOrderableProduct(product: Product | undefined): product is Product {
  return Boolean(product && product.status === "VERIFIED" && Number.isFinite(product.mrp) && product.mrp > 0);
}

function sanitizeUser(value: unknown): UserDetails {
  if (!value || typeof value !== "object") return { ...emptyUser };
  const candidate = value as Partial<Record<keyof UserDetails, unknown>>;
  const safeString = (entry: unknown, maxLength: number) => typeof entry === "string" ? entry.slice(0, maxLength) : "";
  return {
    name: safeString(candidate.name, 120),
    phone: safeString(candidate.phone, 32),
    address: safeString(candidate.address, 500),
  };
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      cart: [],
      user: { ...emptyUser },
      wishlistIds: [],

      addToCart: (product, requestedQuantity = 1) => {
        if (!isOrderableProduct(product)) return;
        const quantity = Number.isFinite(requestedQuantity)
          ? Math.max(1, Math.min(MAX_CART_QUANTITY, Math.floor(requestedQuantity)))
          : 1;
        const existing = get().cart.find((item) => item.product.id === product.id);
        if (existing) {
          if (existing.quantity >= MAX_CART_QUANTITY) return;
          set({
            cart: get().cart.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: Math.min(MAX_CART_QUANTITY, item.quantity + quantity) }
                : item
            ),
          });
        } else {
          set({ cart: [...get().cart, { product, quantity }] });
        }
      },

      removeFromCart: (productId) => set({ cart: get().cart.filter((item) => item.product.id !== productId) }),

      updateQuantity: (productId, quantity) => {
        if (!Number.isFinite(quantity)) return;
        const safeQuantity = Math.floor(quantity);
        if (safeQuantity <= 0) {
          get().removeFromCart(productId);
          return;
        }
        set({
          cart: get().cart.map((item) =>
            item.product.id === productId
              ? { ...item, quantity: Math.min(MAX_CART_QUANTITY, safeQuantity) }
              : item
          ),
        });
      },

      clearCart: () => set({ cart: [] }),
      setUser: (user) => set({ user: sanitizeUser(user) }),

      toggleWishlist: (productId) => {
        if (!productId) return;
        const current = get().wishlistIds;
        set({
          wishlistIds: current.includes(productId)
            ? current.filter((id) => id !== productId)
            : [...current, productId],
        });
      },

      removeFromWishlist: (productId) => set({ wishlistIds: get().wishlistIds.filter((id) => id !== productId) }),

      getCartTotal: () => get().cart.reduce((sum, item) => {
        const unitPrice = Number.isFinite(item.product.offerPrice) ? item.product.offerPrice : item.product.mrp;
        const lineTotal = unitPrice * item.quantity;
        return Number.isFinite(lineTotal) && lineTotal > 0 ? sum + lineTotal : sum;
      }, 0),

      getCartCount: () => get().cart.reduce((sum, item) => sum + Math.min(MAX_CART_QUANTITY, item.quantity), 0),
    }),
    {
      name: "hari-ram-awpl-store",
      version: 5,
      skipHydration: true,
      // Resolve saved SKU identifiers against the current catalogue. Never trust
      // stale persisted prices, orderability flags or unbounded quantities.
      migrate: async (persistedState) => {
        const { products } = await import("@/data/products");
        const currentProducts = new Map(products.map((product) => [product.id, product]));
        const saved = persistedState as { cart?: unknown; user?: unknown; wishlistIds?: unknown };
        const cartById = new Map<string, CartItem>();
        const savedCart = Array.isArray(saved.cart) ? saved.cart : [];

        savedCart.forEach((candidate) => {
          if (!candidate || typeof candidate !== "object") return;
          const savedItem = candidate as {
            product?: { id?: unknown };
            quantity?: unknown;
            variant?: { id?: unknown };
          };
          const productId = typeof savedItem.product?.id === "string" ? savedItem.product.id : "";
          const variantId = typeof savedItem.variant?.id === "string" ? savedItem.variant.id : "";
          const matchedProduct =
            (variantId ? currentProducts.get(`${productId}-${variantId}`) : undefined) ??
            currentProducts.get(productId);
          if (!isOrderableProduct(matchedProduct)) return;

          const rawQuantity = typeof savedItem.quantity === "number" ? savedItem.quantity : 1;
          const quantity = Number.isFinite(rawQuantity)
            ? Math.max(1, Math.min(MAX_CART_QUANTITY, Math.floor(rawQuantity)))
            : 1;
          const existing = cartById.get(matchedProduct.id);
          cartById.set(matchedProduct.id, {
            product: matchedProduct,
            quantity: Math.min(MAX_CART_QUANTITY, quantity + (existing?.quantity ?? 0)),
          });
        });

        const wishlistIds = Array.isArray(saved.wishlistIds)
          ? Array.from(new Set(saved.wishlistIds.filter(
              (id): id is string => typeof id === "string" && currentProducts.has(id)
            )))
          : [];

        return { cart: Array.from(cartById.values()), user: sanitizeUser(saved.user), wishlistIds };
      },
      partialize: (state) => ({ cart: state.cart, user: state.user, wishlistIds: state.wishlistIds }),
    }
  )
);

export function generateWhatsAppMessage(
  cart: CartItem[],
  user: UserDetails,
  total: number,
  locale: PriceLocale = "en",
  addressMeta: { landmark?: string; addressLabel?: "home" | "shop" | "office" } = {},
) {
  const isHindi = locale === "hi";
  const numberLocale = isHindi ? "hi-IN" : "en-IN";
  const numberFormatter = new Intl.NumberFormat(numberLocale);
  const lines: string[] = [];

  lines.push(isHindi
    ? "*Hari Ram AWPL Store - उत्पाद पूछताछ*"
    : "*Hari Ram AWPL Store - Product Enquiry*");
  lines.push("");
  lines.push(isHindi ? "*उत्पाद विवरण*" : "*Product details*");

  cart.forEach((item, index) => {
    const productName = isHindi && item.product.nameHi
      ? item.product.nameHi
      : item.product.name;
    const packSize = item.product.qty || (isHindi ? "उल्लेखित नहीं" : "Not listed");
    const lineMrp = item.product.mrp * item.quantity;
    const lineOffer = (item.product.offerPrice ?? item.product.mrp) * item.quantity;

    lines.push(`${numberFormatter.format(index + 1)}. ${productName}`);
    lines.push(`   ${isHindi ? "पैक आकार" : "Pack size"}: ${packSize}`);
    lines.push(`   ${isHindi ? "मात्रा" : "Quantity"}: ${numberFormatter.format(item.quantity)}`);
    lines.push(`   MRP: ${formatPrice(lineMrp, locale)}`);
    lines.push(`   ${isHindi ? "ऑफ़र मूल्य" : "Offer price"}: ${formatPrice(lineOffer, locale)}`);
  });

  lines.push("");
  const mrpTotal = cart.reduce((sum, item) => sum + item.product.mrp * item.quantity, 0);
  lines.push(isHindi
    ? `*कुल (एमआरपी):* ${formatPrice(mrpTotal, locale)}`
    : `*Total (MRP):* ${formatPrice(mrpTotal, locale)}`);
  lines.push(isHindi
    ? `*कुल ऑफ़र मूल्य:* ${formatPrice(total, locale)}`
    : `*Total offer price:* ${formatPrice(total, locale)}`);
  lines.push("");
  lines.push(isHindi
    ? "*भुगतान: Cash on Delivery (Direct to Seller) — सीधे सेलर को भुगतान करें।*"
    : "*Payment: Cash on Delivery (Direct to Seller)*");
  lines.push("");
  lines.push(isHindi
    ? "*पायलट क्षेत्र:* सीकर, राजस्थान (332 PIN से शुरू)"
    : "*Pilot area:* Sikar, Rajasthan (PIN prefix 332)");
  lines.push("");
  lines.push(isHindi ? "*ग्राहक का विवरण*" : "*Customer details*");
  lines.push(`${isHindi ? "नाम" : "Name"}: ${user.name || (isHindi ? "उपलब्ध नहीं" : "Not provided")}`);
  lines.push(`${isHindi ? "फ़ोन" : "Phone"}: ${user.phone || (isHindi ? "उपलब्ध नहीं" : "Not provided")}`);
  lines.push(`${isHindi ? "पता" : "Address"}: ${user.address || (isHindi ? "उपलब्ध नहीं" : "Not provided")}`);
  if (addressMeta.addressLabel) {
    const addressType = isHindi
      ? ({ home: "घर", shop: "दुकान", office: "ऑफिस" } as const)[addressMeta.addressLabel]
      : ({ home: "Home", shop: "Shop", office: "Office" } as const)[addressMeta.addressLabel];
    lines.push(`${isHindi ? "पते का प्रकार" : "Address type"}: ${addressType}`);
  }
  if (addressMeta.landmark?.trim()) {
    const safeLandmark = addressMeta.landmark.trim().replace(/[\r\n]+/g, " ").slice(0, 120);
    lines.push(`${isHindi ? "लैंडमार्क" : "Landmark"}: ${safeLandmark}`);
  }
  lines.push("");
  lines.push(isHindi
    ? "ऑर्डर स्वीकार करने से पहले कृपया स्टॉक, वर्तमान एमआरपी और डिलीवरी की पुष्टि करें।"
    : "Please confirm stock, current MRP and delivery before accepting an order.");
  lines.push("");
  lines.push(isHindi
    ? "नोट: यह केवल एक पूछताछ है, ऑर्डर की स्वीकृति नहीं।"
    : "Note: This is an enquiry only, not order acceptance.");

  return lines.join("\n");
}
function normalizeSellerWhatsAppNumber(value: string | undefined): string | null {
  let digits = (value ?? "").replace(/[^0-9]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("91")) digits = digits.slice(2);
  digits = digits.replace(/^0+/, "");
  return /^[6-9][0-9]{9}$/.test(digits) ? "91" + digits : null;
}

export function getWhatsAppUrl(message: string): string | null {
  const phone = normalizeSellerWhatsAppNumber(process.env.NEXT_PUBLIC_SELLER_WHATSAPP_NUMBER);
  if (!phone) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
