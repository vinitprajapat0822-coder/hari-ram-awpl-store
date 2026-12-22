export type SupportedStoreLanguage = "en" | "hi";

export interface StoreOpeningHours {
  /** JavaScript weekday numbers: Sunday = 0, Saturday = 6. */
  daysOfWeek: number[];
  /** Local 24-hour clock time, HH:mm. */
  opensAt: string;
  /** Local 24-hour clock time, HH:mm. */
  closesAt: string;
  timeZone: string;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  city: string;
  state: string;
  openingHours: StoreOpeningHours;
  /** Placeholder ranking score only. Never represents stock or live capacity. */
  capacity: number | null;
  isActive: boolean;
  supportedLanguages: SupportedStoreLanguage[];
  isMock: boolean;
}

export interface StoreLocation {
  city: string;
  state: string;
  pincode: string;
  address: string;
  lat: number | null;
  lng: number | null;
  source: "gps" | "manual";
  coordinateAccuracy: "gps" | "city-reference" | "unknown";
}

export interface RankedStore extends Store {
  distanceKm: number;
  isOpen: boolean;
}
