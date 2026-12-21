"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { StoreLocation } from "@/types/store";

type LocationContextValue = {
  location: StoreLocation | null;
  selectedStoreId: string | null;
  ready: boolean;
  saveLocation: (location: StoreLocation) => void;
  clearLocation: () => void;
  selectStore: (storeId: string | null) => void;
};

type PersistedLocationState = {
  version: 1;
  location: StoreLocation | null;
  selectedStoreId: string | null;
};

const STORAGE_KEY = "hari-ram-location-v1";
const LocationContext = createContext<LocationContextValue | null>(null);

function validLocation(value: unknown): value is StoreLocation {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StoreLocation>;
  const validCoordinate = (coordinate: unknown, min: number, max: number) =>
    coordinate === null || (typeof coordinate === "number" && Number.isFinite(coordinate) && coordinate >= min && coordinate <= max);
  return typeof candidate.city === "string"
    && typeof candidate.state === "string"
    && typeof candidate.pincode === "string"
    && typeof candidate.address === "string"
    && validCoordinate(candidate.lat, -90, 90)
    && validCoordinate(candidate.lng, -180, 180)
    && (candidate.source === "gps" || candidate.source === "manual")
    && (candidate.coordinateAccuracy === "gps" || candidate.coordinateAccuracy === "city-reference" || candidate.coordinateAccuracy === "unknown");
}

function readSavedState(): PersistedLocationState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, location: null, selectedStoreId: null };
    const parsed = JSON.parse(raw) as Partial<PersistedLocationState>;
    return {
      version: 1,
      location: validLocation(parsed.location) ? parsed.location : null,
      selectedStoreId: typeof parsed.selectedStoreId === "string" ? parsed.selectedStoreId : null,
    };
  } catch {
    return { version: 1, location: null, selectedStoreId: null };
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<StoreLocation | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const saved = readSavedState();
      setLocation(saved.location);
      setSelectedStoreId(saved.selectedStoreId);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  const persist = useCallback((nextLocation: StoreLocation | null, nextStoreId: string | null) => {
    setLocation(nextLocation);
    setSelectedStoreId(nextStoreId);
    try {
      const value: PersistedLocationState = { version: 1, location: nextLocation, selectedStoreId: nextStoreId };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // The current selection remains available in memory if storage is disabled.
    }
  }, []);

  const saveLocation = useCallback((nextLocation: StoreLocation) => {
    if (!validLocation(nextLocation)) return;
    persist(nextLocation, null);
  }, [persist]);

  const clearLocation = useCallback(() => {
    persist(null, null);
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* In-memory clear still applies. */ }
  }, [persist]);

  const selectStore = useCallback((storeId: string | null) => {
    setSelectedStoreId(storeId);
    try {
      const current = readSavedState();
      const value: PersistedLocationState = { version: 1, location, selectedStoreId: storeId };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      // Keep the existing location if the location was only loaded in memory.
      if (!current.location && location) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, location, selectedStoreId: storeId }));
      }
    } catch {
      // Selection remains available for the current page.
    }
  }, [location]);

  const value = useMemo(() => ({
    location,
    selectedStoreId,
    ready,
    saveLocation,
    clearLocation,
    selectStore,
  }), [location, selectedStoreId, ready, saveLocation, clearLocation, selectStore]);

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("useLocation must be used within LocationProvider");
  return context;
}
