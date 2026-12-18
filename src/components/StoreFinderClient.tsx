"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, Store as StoreIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import { awplStoreRegistry } from "@/data/awpl-stores";
import { storeRoutingPolicy } from "@/data/store-routing-config";
import { useLanguage } from "@/i18n/useLanguage";
import { useStore } from "@/store/useStore";
import { findNearestEligibleStores } from "@/lib/store-routing";

type LocationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; latitude: number; longitude: number; checkedAtMs: number }
  | { status: "error"; message: string };

export default function StoreFinderClient() {
  const { t, formatNumber } = useLanguage();
  const cart = useStore((state) => state.cart);
  const [location, setLocation] = useState<LocationState>({ status: "idle" });

  const requestedItems = useMemo(
    () => cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
    [cart]
  );

  const eligibleStores = useMemo(() => {
    if (
      location.status !== "ready" ||
      !storeRoutingPolicy ||
      !awplStoreRegistry.length ||
      !requestedItems.length
    ) return [];

    return findNearestEligibleStores(
      awplStoreRegistry,
      { latitude: location.latitude, longitude: location.longitude },
      requestedItems,
      new Date(location.checkedAtMs),
      storeRoutingPolicy
    );
  }, [location, requestedItems]);

  const requestLocation = () => {
    if (!storeRoutingPolicy || !awplStoreRegistry.length) return;
    if (!requestedItems.length) {
      setLocation({ status: "error", message: t("storeFinderAddProducts") });
      return;
    }
    if (!("geolocation" in navigator)) {
      setLocation({ status: "error", message: t("storeFinderLocationUnsupported") });
      return;
    }

    setLocation({ status: "loading" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          status: "ready",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          checkedAtMs: Date.now(),
        });
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? t("storeFinderLocationDenied")
            : error.code === error.TIMEOUT
              ? t("storeFinderLocationTimeout")
              : t("storeFinderLocationUnavailable");
        setLocation({ status: "error", message });
      },
      {
        enableHighAccuracy: false,
        maximumAge: 300_000,
        timeout: 10_000,
      }
    );
  };

  const routingConfigured = Boolean(storeRoutingPolicy && awplStoreRegistry.length);

  return (
    <>
      <Navbar />
      <main className="mx-auto min-h-[65vh] w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
        <section className="hero-panel relative overflow-hidden rounded-[28px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="relative z-10 max-w-3xl">
            <p className="hero-eyebrow">
              <MapPin size={13} aria-hidden="true" />
              {t("storeFinderEyebrow")}
            </p>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
              {t("storeFinderTitle")}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
              {t("storeFinderIntro")}
            </p>
          </div>
        </section>

        <section className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <div className="glass-card rounded-[24px] p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-teal-200/20 bg-teal-200/10 text-teal-100">
                <StoreIcon size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-white">{t("storeFinderDataUnavailableTitle")}</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">{t("storeFinderDataUnavailableBody")}</p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-amber-200/20 bg-amber-200/[0.06] p-4">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-100/90">
                {t("storeFinderSetupStatus")}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/75">
                {t("storeFinderNoVerifiedRecords")}
              </p>
            </div>

            <button
              type="button"
              onClick={requestLocation}
              disabled={!routingConfigured || location.status === "loading"}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-teal-100/25 bg-teal-100/10 px-4 py-3 text-sm font-bold text-teal-50 transition hover:bg-teal-100/15 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
            >
              <MapPin size={17} aria-hidden="true" />
              {location.status === "loading" ? t("loading") : t("storeFinderUseLocation")}
            </button>

            {location.status === "error" && (
              <p role="status" className="mt-3 text-sm text-amber-100/90">{location.message}</p>
            )}

            {location.status === "ready" && eligibleStores.length === 0 && (
              <p role="status" className="mt-3 text-sm text-white/75">{t("storeFinderNoEligibleStore")}</p>
            )}

            {eligibleStores.length > 0 && (
              <div className="mt-6 space-y-3" aria-live="polite">
                {eligibleStores.map((store) => (
                  <article key={store.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                    <h3 className="font-bold text-white">{store.name}</h3>
                    <p className="mt-1 text-sm leading-6 text-white/70">{store.address}</p>
                    <p className="mt-2 text-xs font-semibold text-teal-100">
                      {formatNumber(Number(store.distanceKm.toFixed(1)))} {t("storeFinderDistanceUnit")}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="glass-card rounded-[24px] p-5 sm:p-7">
            <div className="flex items-center gap-2 text-teal-100">
              <ShieldCheck size={18} aria-hidden="true" />
              <h2 className="font-bold">{t("storeFinderPrivacyTitle")}</h2>
            </div>
            <p className="mt-3 text-sm leading-7 text-white/75">{t("storeFinderPrivacyBody")}</p>
            <div className="mt-5 border-t border-white/10 pt-5">
              <h3 className="text-sm font-bold text-white">{t("storeFinderCartTitle")}</h3>
              <p className="mt-2 text-sm leading-6 text-white/70">
                {t("storeFinderCartCount").replace("{count}", formatNumber(cart.length))}
              </p>
              <Link
                href="/cart/"
                prefetch={false}
                className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.06]"
              >
                {t("browseProducts")}
              </Link>
            </div>
          </aside>
        </section>

        <p className="mx-auto mt-6 max-w-4xl text-center text-xs leading-6 text-white/55">
          {t("storeFinderNoMapYet")}
        </p>
      </main>
    </>
  );
}
