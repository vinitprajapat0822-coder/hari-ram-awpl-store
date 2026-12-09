import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type DisplayLanguage = "en" | "hi";

const devanagariDigits = "०१२३४५६७८९";

export function formatNumber(value: number, lang: DisplayLanguage = "en") {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN-u-nu-deva" : "en-IN").format(value);
}

export function formatPrice(price: number, lang: DisplayLanguage = "en") {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN-u-nu-deva" : "en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatPackSize(value: string | null | undefined, lang: DisplayLanguage = "en") {
  if (!value) return "";
  if (lang === "en") return value;

  const translated = value
    .replace(/\bLTR\b/gi, "लीटर")
    .replace(/\bL\b/gi, "लीटर")
    .replace(/\bML\b/gi, "मिलीलीटर")
    .replace(/\bGMS?\b/gi, "ग्राम")
    .replace(/\bKGS?\b/gi, "किलोग्राम")
    .replace(/\bSPF\b/gi, "एसपीएफ़")
    .replace(/\bPA\b/gi, "पीए")
    .replace(/\bXS\b/gi, "एक्स-स्मॉल")
    .replace(/\bXL\b/gi, "एक्स-लार्ज")
    .replace(/\bUNIT(S)?\b/gi, "इकाई")
    .replace(/\bPACK(S)?\b/gi, "पैक")
    .replace(/\bNUMBER\b/gi, "नग")
    .replace(/\bNOS?\b/gi, "नग")
    .replace(/\bPCS?\b/gi, "नग");

  return translated.replace(/\d/g, (digit) => devanagariDigits[Number(digit)]);
}
