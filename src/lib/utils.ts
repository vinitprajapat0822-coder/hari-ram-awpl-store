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
  if (lang === "en") return value.replace(/(\\d+)\\.0+(?=\\s)/g, "$1");

  const unitNames: Readonly<Record<string, string>> = {
    LTR: "लीटर", L: "लीटर", ML: "मिलीलीटर", GM: "ग्राम", GMS: "ग्राम",
    KG: "किलोग्राम", KGS: "किलोग्राम", NUMBER: "नग", NO: "नग", NOS: "नग",
    UNIT: "इकाई", UNITS: "इकाई", PC: "नग", PCS: "नग",
  };

  const translated = value
    .replace(/\bPACK\s+OF\s+(\d+)\b/gi, (_match, count: string) => count + " का पैक")
    .replace(/(\d+(?:\.\d+)?)\s*(LTR|ML|GMS?|KGS?|GM|KG|L|NUMBER|NOS?|NO|UNITS?|PCS?|PC)\b/gi, (_match, amount: string, unit: string) => {
      const normalizedAmount = Number.isFinite(Number(amount)) ? String(Number(amount)) : amount;
      return normalizedAmount + " " + (unitNames[unit.toUpperCase()] ?? unit);
    })
    .replace(/\bXS\b/gi, "एक्स-स्मॉल")
    .replace(/\bXXL\b/gi, "एक्स-एक्स-लार्ज")
    .replace(/\bXL\b/gi, "एक्स-लार्ज")
    .replace(/\bSPF\b/gi, "एसपीएफ़")
    .replace(/\bPA\b/gi, "पीए");

  return translated.replace(/\d/g, (digit) => devanagariDigits[Number(digit)]);
}
