import type { RankedStore, Store, StoreLocation } from "@/types/store";
import { mockStores } from "@/data/mockStores";

const EARTH_RADIUS_KM = 6371.0088;

export function haversineDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(toLat - fromLat);
  const longitudeDelta = toRadians(toLng - fromLng);
  const fromLatitude = toRadians(fromLat);
  const toLatitude = toRadians(toLat);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  const centralAngle = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(Math.max(0, 1 - haversine)));
  return EARTH_RADIUS_KM * centralAngle;
}

function readLocalClock(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekdayIndex: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  return {
    day: weekdayIndex[values.weekday] ?? date.getDay(),
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function toMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function isStoreOpenAt(store: Store, date: Date = new Date()): boolean {
  const hours = store.openingHours;
  const opensAt = toMinutes(hours.opensAt);
  const closesAt = toMinutes(hours.closesAt);
  if (opensAt === null || closesAt === null) return false;
  const local = readLocalClock(date, hours.timeZone);
  if (!hours.daysOfWeek.includes(local.day)) return false;
  if (opensAt === closesAt) return false;
  if (opensAt < closesAt) return local.minutes >= opensAt && local.minutes < closesAt;
  return local.minutes >= opensAt || local.minutes < closesAt;
}

export function findNearestStores(
  location: Pick<StoreLocation, "lat" | "lng">,
  stores: Store[] = mockStores,
  now: Date = new Date(),
  limit = 3,
): RankedStore[] {
  if (
    typeof location.lat !== "number" ||
    typeof location.lng !== "number" ||
    !Number.isFinite(location.lat) ||
    !Number.isFinite(location.lng) ||
    location.lat < -90 || location.lat > 90 ||
    location.lng < -180 || location.lng > 180
  ) return [];

  const safeLimit = Math.max(1, Math.min(3, Math.floor(limit) || 3));
  return stores
    .filter((store) => store.isActive)
    .map((store) => ({
      ...store,
      isOpen: isStoreOpenAt(store, now),
      distanceKm: haversineDistanceKm(location.lat as number, location.lng as number, store.lat, store.lng),
    }))
    // Eligibility and ranking order: active stores only; open first; then the
    // explicit demo capacity priority; then true Haversine distance.
    .sort((a, b) => {
      if (a.isOpen !== b.isOpen) return Number(b.isOpen) - Number(a.isOpen);
      const aCapacity = a.capacity ?? Number.NEGATIVE_INFINITY;
      const bCapacity = b.capacity ?? Number.NEGATIVE_INFINITY;
      if (aCapacity !== bCapacity) return bCapacity - aCapacity;
      return a.distanceKm - b.distanceKm;
    })
    .slice(0, safeLimit);
}
