import type { Store } from "@/types/store";
import { en, type TranslationKey } from "@/i18n/en";
import { hi } from "@/i18n/hi";

type StoreLabelKeys = { name: TranslationKey; city: TranslationKey; state: TranslationKey };

const labelKeys: Record<string, StoreLabelKeys> = {
  "demo-jaipur-a": { name: "demoStoreAName", city: "cityJaipur", state: "stateRajasthan" },
  "demo-jaipur-b": { name: "demoStoreBName", city: "cityJaipur", state: "stateRajasthan" },
  "demo-jaipur-c": { name: "demoStoreCName", city: "cityJaipur", state: "stateRajasthan" },
  "demo-delhi-a": { name: "demoStoreDName", city: "cityDelhi", state: "stateDelhi" },
  "demo-mumbai-a": { name: "demoStoreEName", city: "cityMumbai", state: "stateMaharashtra" },
  "demo-bengaluru-a": { name: "demoStoreFName", city: "cityBengaluru", state: "stateKarnataka" },
  "demo-hyderabad-inactive": { name: "demoStoreGName", city: "cityHyderabad", state: "stateTelangana" },
};

export function getLocalizedStoreLabels(store: Store, locale: "en" | "hi") {
  const dictionary = locale === "hi" ? hi : en;
  const keys = labelKeys[store.id];
  if (!keys) return { name: store.name, city: store.city, state: store.state };
  return {
    name: dictionary[keys.name],
    city: dictionary[keys.city],
    state: dictionary[keys.state],
  };
}
