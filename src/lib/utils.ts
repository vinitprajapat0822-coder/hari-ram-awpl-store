import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export type DisplayLanguage = "en" | "hi";

export function formatLocalizedNumber(value: number, lang: DisplayLanguage = "en") {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN-u-nu-deva" : "en-IN").format(value);
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}
