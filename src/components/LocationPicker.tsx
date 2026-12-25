"use client";

import { useState, type FormEvent } from "react";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { MapPin, LocateFixed, LoaderCircle, X } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { useLocation } from "@/providers/LocationProvider";
import { cityReferencePoints } from "@/data/mockStores";
import type { StoreLocation } from "@/types/store";

function getCityReference(city: string) {
  const key = city.trim().toLocaleLowerCase();
  return cityReferencePoints[key] ?? null;
}

type Coordinates = { latitude: number; longitude: number };

async function getCurrentCoordinates(): Promise<Coordinates> {
  if (Capacitor.isNativePlatform()) {
    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  }

  if (!("geolocation" in navigator)) throw new Error("GEOLOCATION_UNSUPPORTED");
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }),
      reject,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

type ReverseGeocodeResult = { city: string; state: string; pincode: string; locality: string };

async function reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodeResult> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: "en",
  });
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(
      "https://api.bigdatacloud.net/data/reverse-geocode-client?" + params.toString(),
      { signal: controller.signal, cache: "no-store" },
    );
    if (!response.ok) throw new Error("REVERSE_GEOCODE_FAILED");
    const data: unknown = await response.json();
    if (!data || typeof data !== "object") throw new Error("REVERSE_GEOCODE_INVALID");
    const result = data as Record<string, unknown>;
    const safeText = (value: unknown, maxLength = 100) =>
      typeof value === "string" ? value.trim().slice(0, maxLength) : "";
    const rawPostcode = safeText(result.postcode, 20);
    const pincode = rawPostcode.match(/(?:^|\D)(\d{6})(?:\D|$)/)?.[1] ?? "";
    const locality = safeText(result.locality, 120)
      || safeText(result.localityName, 120)
      || safeText(result.city, 120);
    return {
      city: safeText(result.city, 100),
      state: safeText(result.principalSubdivision, 100),
      pincode,
      locality,
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export default function LocationPicker() {
  const { t } = useLanguage();
  const { location, ready, saveLocation, clearLocation } = useLocation();
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  const setStatus = (key: string, isError = false) => {
    setMessage(key);
    setMessageIsError(isError);
  };

  const captureCurrentLocation = async () => {
    setMessage("");
    setBusy(true);
    try {
      const coordinates = await getCurrentCoordinates();
      const fallback = {
        city: city.trim() || location?.city || "",
        state: location?.state ?? "",
        pincode: pincode.trim() || location?.pincode || "",
        address: address.trim() || location?.address || "",
      };

      let resolved = fallback;
      let geocoded = false;
      try {
        const result = await reverseGeocode(coordinates.latitude, coordinates.longitude);
        resolved = {
          city: result.city || fallback.city,
          state: result.state || fallback.state,
          pincode: result.pincode || fallback.pincode,
          address: result.locality || fallback.address,
        };
        geocoded = Boolean(result.city || result.pincode || result.locality);
      } catch {
        // Keep the user's manual Sikar / 332xxx values when geocoding times out or fails.
      }

      const next: StoreLocation = {
        ...resolved,
        lat: coordinates.latitude,
        lng: coordinates.longitude,
        source: "gps",
        coordinateAccuracy: "gps",
      };
      saveLocation(next);
      setCity(next.city);
      setPincode(next.pincode);
      setAddress(next.address);
      setStatus(geocoded ? "reverseGeocodeSuccess" : "reverseGeocodeFallback", !geocoded);
    } catch (error) {
      const errorCode = error && typeof error === "object" && "code" in error
        ? (error as { code?: number }).code
        : undefined;
      const errorMessage = error instanceof Error ? error.message : "";
      if (errorMessage === "GEOLOCATION_UNSUPPORTED") {
        setStatus("geolocationUnsupported", true);
      } else if (errorCode === 1 || /permission/i.test(errorMessage)) {
        setStatus("locationPermissionDenied", true);
      } else {
        setStatus("locationUnavailable", true);
      }
    } finally {
      setBusy(false);
    }
  };

  const saveManualLocation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedCity = city.trim();
    const trimmedPincode = pincode.trim();
    const trimmedAddress = address.trim();
    if (!trimmedCity && !trimmedPincode && !trimmedAddress) {
      setStatus("locationInputRequired", true);
      return;
    }
    const reference = getCityReference(trimmedCity);
    const next: StoreLocation = {
      city: trimmedCity,
      state: reference?.state ?? "",
      pincode: trimmedPincode,
      address: trimmedAddress,
      lat: reference?.lat ?? null,
      lng: reference?.lng ?? null,
      source: "manual",
      coordinateAccuracy: reference ? "city-reference" : "unknown",
    };
    saveLocation(next);
    setStatus(reference ? "manualLocationSaved" : "manualLocationSavedNoCoordinates");
  };

  const locationSummary = [location?.city, location?.pincode, location?.address].filter(Boolean).join(" · ") || (location?.source === "gps" ? t("currentLocationLabel") : "");

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5" data-testid="location-picker">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-teal-100/15 bg-teal-100/[0.07] text-teal-100"><MapPin size={18} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-white">{t("locationSectionTitle")}</h2>
            <p className="mt-1 text-xs leading-5 text-white/65">{t("locationIntro")}</p>
            <p className="mt-1 text-[10px] leading-4 text-white/50">{t("reverseGeocodePrivacy")}</p>
          </div>
        </div>
        {location && (
          <button type="button" onClick={() => { clearLocation(); setStatus("locationCleared"); }} aria-label={t("clearLocation")} title={t("clearLocation")} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white">
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {!ready ? (
        <p className="mt-4 text-xs text-white/60" role="status">{t("locationLoading")}</p>
      ) : (
        <>
          {location && (
            <div className="mt-4 rounded-xl border border-teal-100/15 bg-teal-100/[0.05] px-3 py-2.5" data-testid="saved-location">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-100/75">{t("savedLocationLabel")}</p>
              <p className="mt-1 text-sm font-semibold text-white">{locationSummary || t("currentLocationLabel")}</p>
              <p className="mt-1 text-[10px] leading-4 text-white/60">
                {location.coordinateAccuracy === "city-reference" ? t("cityReferenceNote") : location.coordinateAccuracy === "gps" ? t("gpsCoordinateNote") : t("distanceUnavailable")}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={captureCurrentLocation}
            disabled={busy}
            data-testid="use-current-location"
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-teal-100/25 bg-teal-100/[0.07] px-4 py-2.5 text-xs font-bold text-teal-50 transition-colors hover:bg-teal-100/[0.12] disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <LocateFixed size={15} aria-hidden="true" />}
            {busy ? t("gpsGeocodingLoading") : t("useCurrentLocation")}
          </button>

          <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-wider text-white/35">
            <span className="h-px flex-1 bg-white/10" />
            {t("orEnterManually")}
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={saveManualLocation} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-white/80">
                {t("cityLabel")}
                <input id="location-city" value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" placeholder={t("cityPlaceholder")} className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-teal-100/40" />
              </label>
              <label className="block text-xs font-semibold text-white/80">
                {t("pincodeLabel")}
                <input id="location-pincode" value={pincode} onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="postal-code" placeholder={t("pincodePlaceholder")} className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-teal-100/40" />
              </label>
            </div>
            <label className="block text-xs font-semibold text-white/80">
              {t("addressLabel")}
              <input id="location-address" value={address} onChange={(event) => setAddress(event.target.value)} autoComplete="address-line1" placeholder={t("locationAddressPlaceholder")} maxLength={160} className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-slate-950/50 px-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-teal-100/40" />
            </label>
            <button type="submit" className="btn-cyan flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-extrabold focus-visible:amber">{t("saveLocation")}</button>
          </form>

          {message && (
            <p role={messageIsError ? "alert" : "status"} className={"mt-3 rounded-lg px-3 py-2 text-[11px] leading-5 " + (messageIsError ? "bg-rose-300/[0.07] text-rose-200" : "bg-teal-100/[0.06] text-teal-100/90")}>
              {t(message as Parameters<typeof t>[0])}
            </p>
          )}
        </>
      )}
    </section>
  );
}
