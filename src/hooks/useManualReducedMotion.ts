"use client";

import { useSyncExternalStore } from "react";

const CHANGE_EVENT = "hariram-reduced-motion-change";

function getSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  try {
    return window.localStorage.getItem("hr-reduced-motion") === "true"
      || document.documentElement.dataset.reducedMotion === "true";
  } catch {
    return document.documentElement.dataset.reducedMotion === "true";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

export function notifyReducedMotionPreferenceChanged() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useManualReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
