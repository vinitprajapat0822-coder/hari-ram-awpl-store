import { awplProducts } from "./awpl-products";
import { catalogueCategories, catalogueCategoryFilters } from "./catalogue";
import type {
  ProductImageStatus,
  ProductMasterRecord,
  ProductMasterStatus,
} from "./catalogue";
import { translateProductDescriptionToHindi, translateProductNameToHindi } from "@/i18n/productHindi";
import { formatPackSize } from "@/lib/utils";

export type Product = {
  id: string;
  name: string;
  nameHi: string;
  brand?: string | null;
  category: string;
  subcategory?: string | null;
  description?: string | null;
  descriptionHi: string;
  ingredients?: string[] | null;
  mrp: number;
  qty: string;
  image: string | null;
  imageStatus: ProductImageStatus;
  status: ProductMasterStatus;
  availability: ProductMasterRecord["availability"];
  priceEvidence: ProductMasterRecord["priceEvidence"];
  productSource: ProductMasterRecord["productSource"];
  lastVerifiedAt: string | null;
};

const categoryNameBySlug = new Map(catalogueCategories.map((category) => [category.slug, category.name]));

/** Storefront-safe MRP-only catalogue; product names stay English and Hindi descriptions remain separate. */
export const products: Product[] = awplProducts.flatMap((record) => {
  if (record.mrp === null) return [];
  if (record.category === "wellness" || record.category === "wellroot" || record.category === "agriculture" || record.category === "veterinary" || record.id === "awpl-baby-protein") return [];
  const category = categoryNameBySlug.get(record.category);
  if (!category) return [];

  // Product titles are canonical English catalogue data in every UI language.
  // Keep the legacy nameHi property as an English alias for persisted/older consumers.
  const nameHi = record.name;
  const rawHindiDescription = record.descriptionHi?.trim() ?? "";
  const translatedNamePrefix = record.nameHi?.trim() || translateProductNameToHindi(record.name);
  const hindiDescriptionWithoutTranslatedTitle = translatedNamePrefix && rawHindiDescription.startsWith(translatedNamePrefix)
    ? rawHindiDescription.slice(translatedNamePrefix.length).replace(/^\s*[।.!,:;–—-]\s*/, "").trim()
    : rawHindiDescription;
  const localizedHindiDescription = record.packSize
    ? hindiDescriptionWithoutTranslatedTitle.split(record.packSize).join(formatPackSize(record.packSize, "hi"))
    : hindiDescriptionWithoutTranslatedTitle;
  const descriptionHi = localizedHindiDescription || translateProductDescriptionToHindi(record.name, record.category, record.packSize ?? "");

  return [{
    id: record.id,
    name: record.name,
    nameHi,
    brand: record.brand ?? null,
    category,
    subcategory: record.subcategory ?? null,
    description: record.description ?? null,
    descriptionHi,
    ingredients: record.ingredients ?? null,
    mrp: record.mrp,
    qty: record.packSize ?? "",
    image: record.image.url,
    imageStatus: record.image.status,
    status: record.status,
    availability: record.availability,
    priceEvidence: record.priceEvidence,
    productSource: record.productSource,
    lastVerifiedAt: record.lastVerifiedAt,
  }];
});

export const categories = [...catalogueCategoryFilters];
