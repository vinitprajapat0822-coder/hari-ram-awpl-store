import type { Product } from "@/data/products";

export function getQuickViewRecommendations(
  currentProductId: string,
  catalogue: Product[],
  limit = 4,
  random: () => number = Math.random,
): Product[] {
  const current = catalogue.find((item) => item.id === currentProductId);
  const candidates = catalogue.filter((item) =>
    item.id !== currentProductId &&
    item.status === "VERIFIED" &&
    Number.isFinite(item.mrp) &&
    item.mrp > 0
  );
  const sameCategory = current
    ? candidates.filter((item) => item.category === current.category)
    : [];
  const otherCategories = candidates.filter((item) => !sameCategory.some((same) => same.id === item.id));
  const shuffled = [...sameCategory, ...otherCategories]
    .map((product) => ({ product, order: Math.max(0, Math.min(0.999999999, random())) }))
    .sort((left, right) => left.order - right.order);
  return shuffled.slice(0, Math.max(0, limit)).map((item) => item.product);
}
