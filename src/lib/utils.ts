import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export type DisplayLanguage = "en" | "hi";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLocalizedNumber(value: number, lang: DisplayLanguage = "en") {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN-u-nu-deva" : "en-IN").format(value);
}

export function formatPrice(price: number, lang: DisplayLanguage = "en") {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN-u-nu-deva" : "en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

const hindiPackUnits: Record<string, string> = {
  ML: "मिलीलीटर",
  MLS: "मिलीलीटर",
  GM: "ग्राम",
  GMS: "ग्राम",
  KG: "किलोग्राम",
  KGS: "किलोग्राम",
  LTR: "लीटर",
  L: "लीटर",
  LITRE: "लीटर",
  LITER: "लीटर",
  NUMBER: "नग",
  NO: "नग",
  NOS: "नग",
  PC: "नग",
  PCS: "नग",
  PCE: "नग",
};

export function formatPackSize(value: string | null | undefined, lang: DisplayLanguage = "en") {
  const raw = value?.trim();
  if (!raw) return "";
  if (lang === "en") return raw;

  const match = /^(\\d+(?:\\.\\d+)?)\\s*(ML|MLS|GM|GMS|KG|KGS|LTR|LITRE|LITER|L|NUMBER|NOS|NO|PCS|PC|PCE)$/i.exec(raw);
  if (!match) return raw;

  const amount = match[1].replace(/\\d/g, (digit) => "०१२३४५६७८९"[Number(digit)]);
  const unit = hindiPackUnits[match[2].toUpperCase()];
  return unit ? amount + " " + unit : raw;
}
