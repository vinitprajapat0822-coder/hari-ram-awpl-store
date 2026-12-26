"use client";

import { useEffect } from "react";
import { useStore } from "@/store/useStore";

const STORE_KEY = "hari-ram-awpl-store";
const STORE_VERSION = 5;

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

/**
 * Reject malformed envelopes before handing them to Zustand's JSON storage.
 * Older versions remain eligible for the existing catalogue migration.
 */
function isValidPersistedEnvelope(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.state)) return false;

  const version = value.version;
  if (typeof version === "number" && version > STORE_VERSION) return false;

  // Legacy payloads are sanitized by the versioned migrate() function.
  if (version !== STORE_VERSION) return true;

  const state = value.state;
  if (!Array.isArray(state.cart) || !Array.isArray(state.wishlistIds) || !isRecord(state.user)) {
    return false;
  }

  const validCart = state.cart.every((entry) => {
    if (!isRecord(entry) || !isRecord(entry.product)) return false;
    const product = entry.product;
    return (
      typeof product.id === "string" &&
      typeof product.name === "string" &&
      typeof product.category === "string" &&
      typeof product.mrp === "number" &&
      Number.isFinite(product.mrp) &&
      typeof product.offerPrice === "number" &&
      Number.isFinite(product.offerPrice) &&
      typeof entry.quantity === "number" &&
      Number.isInteger(entry.quantity) &&
      entry.quantity >= 1 &&
      entry.quantity <= 99
    );
  });

  return validCart && state.wishlistIds.every((id) => typeof id === "string");
}

function resetPersistedStore() {
  try {
    window.localStorage.removeItem(STORE_KEY);
  } catch {
    // Storage may be unavailable in private/restricted browser contexts.
  }

  try {
    useStore.setState({
      cart: [],
      user: { name: "", phone: "", address: "" },
      wishlistIds: [],
    });
  } catch {
    // Keep the UI usable even when the browser blocks persistent storage.
  }
}

function rehydrateSafely() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw !== null && !isValidPersistedEnvelope(JSON.parse(raw) as unknown)) {
      resetPersistedStore();
      return;
    }
  } catch {
    resetPersistedStore();
    return;
  }

  void useStore.persist.rehydrate();
}

export default function StoreHydration() {
  useEffect(() => {
    rehydrateSafely();

    // Zustand persists to localStorage, but does not automatically refresh
    // another open tab. Rehydrate only when this store's key changes elsewhere.
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORE_KEY) return;

      if (event.newValue === null) {
        resetPersistedStore();
      } else {
        rehydrateSafely();
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return null;
}
