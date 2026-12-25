"use client";

type Listener = () => void;

let isOpen = false;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

export function subscribeAccountSidebar(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAccountSidebarSnapshot() {
  return isOpen;
}

export function getAccountSidebarServerSnapshot() {
  return false;
}

/**
 * Keep the open request in a synchronous module store. Unlike a one-shot
 * window event, the state is observable even when a click arrives before
 * React has finished hydrating the drawer subscription.
 */
export function openAccountSidebar() {
  if (isOpen) return;
  isOpen = true;
  emitChange();
}

export function closeAccountSidebar() {
  if (!isOpen) return;
  isOpen = false;
  emitChange();
}
