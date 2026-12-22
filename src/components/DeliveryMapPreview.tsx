"use client";

import type { OrderRecord } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";

type Props = {
  order: Pick<OrderRecord,
    | "pickup_latitude" | "pickup_longitude"
    | "dropoff_latitude" | "dropoff_longitude"
    | "coordinates_verified" | "coordinates_are_demo"
  >;
};

function validCoordinate(value: number | null | undefined, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

export default function DeliveryMapPreview({ order }: Props) {
  const { t } = useLanguage();
  const pickupLat = order.pickup_latitude;
  const pickupLng = order.pickup_longitude;
  const dropoffLat = order.dropoff_latitude;
  const dropoffLng = order.dropoff_longitude;

  if (!validCoordinate(pickupLat, -90, 90)
    || !validCoordinate(pickupLng, -180, 180)
    || !validCoordinate(dropoffLat, -90, 90)
    || !validCoordinate(dropoffLng, -180, 180)) {
    return null;
  }

  // Coordinates are treated as preview-only unless explicitly verified by the
  // trusted server/store workflow. Demo coordinates never load a third-party map.
  const verifiedCoordinates = order.coordinates_verified === true
    && order.coordinates_are_demo !== true;
  const minLat = Math.min(pickupLat, dropoffLat);
  const maxLat = Math.max(pickupLat, dropoffLat);
  const minLng = Math.min(pickupLng, dropoffLng);
  const maxLng = Math.max(pickupLng, dropoffLng);
  const padLat = Math.max((maxLat - minLat) * 0.2, 0.005);
  const padLng = Math.max((maxLng - minLng) * 0.2, 0.005);
  const mapUrl = new URL("https://www.openstreetmap.org/export/embed.html");
  mapUrl.searchParams.set("bbox", [
    minLng - padLng, minLat - padLat, maxLng + padLng, maxLat + padLat,
  ].join(","));
  mapUrl.searchParams.set("layer", "mapnik");
  mapUrl.searchParams.set("marker", `${dropoffLat},${dropoffLng}`);

  return (
    <section
      data-testid="delivery-map-preview"
      aria-label={t("deliveryMapPreview")}
      className="glass-card min-w-0 rounded-[22px] p-5 sm:p-6"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-extrabold text-white">{t("deliveryMapPreview")}</h2>
          <p className="mt-1 text-xs leading-5 text-white/60">{t("deliveryRouteDescription")}</p>
        </div>
        {!verifiedCoordinates && (
          <span className="shrink-0 rounded-full border border-amber-200/25 bg-amber-200/[0.07] px-2.5 py-1 text-[10px] font-bold text-amber-50">
            {t("deliveryDemoPreview")}
          </span>
        )}
      </div>

      <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/50">{t("deliveryFromStore")}</p>
          <p className="mt-1 break-all text-xs font-semibold text-white">
            {pickupLat.toFixed(5)}, {pickupLng.toFixed(5)}
          </p>
        </div>
        <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.035] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/50">{t("deliveryToDropoff")}</p>
          <p className="mt-1 break-all text-xs font-semibold text-white">
            {dropoffLat.toFixed(5)}, {dropoffLng.toFixed(5)}
          </p>
        </div>
      </div>

      {verifiedCoordinates ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
          <iframe
            title={t("deliveryInteractiveMap")}
            src={mapUrl.toString()}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-48 w-full border-0"
          />
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-amber-100/15 bg-amber-100/[0.04] p-3 text-xs leading-5 text-amber-50/80">
          {t("deliveryMapDemoDisclaimer")}
        </p>
      )}
    </section>
  );
}
