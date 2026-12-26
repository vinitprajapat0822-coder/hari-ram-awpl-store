import { awplProducts } from "./awpl-products";
import { productEnrichmentGenerated } from "./product-enrichment.generated";
import type { ProductSpecification } from "@/types/product-enrichment";
import { getOfferPrice } from "@/lib/offer-pricing";
import { catalogueCategories, catalogueCategoryFilters } from "./catalogue";
import type {
  ProductImageStatus,
  ProductMasterRecord,
  ProductMasterStatus,
} from "./catalogue";
import {
  getTranslationStatus,
  translateProductDescriptionToHindi,
  translateProductNameToHindi,
  type TranslationStatus,
} from "@/i18n/productHindi";

export type Product = {
  id: string;
  name: string;
  nameHi: string;
  translationStatus?: TranslationStatus;
  brand?: string | null;
  category: string;
  subcategory?: string | null;
  description?: string | null;
  descriptionHi: string;
  ingredients?: string[] | null;
  mrp: number;
  offerPrice: number;
  qty: string;
  image: string | null;
  images: string[];
  highlights: string[];
  directions: string[];
  specifications: ProductSpecification[];
  enrichmentStatus: "VERIFIED" | "PARTIAL" | "UNVERIFIED";
  variantGroup: string | null;
  variantCount: number;
  imageStatus: ProductImageStatus;
  status: ProductMasterStatus;
  availability: ProductMasterRecord["availability"];
  priceEvidence: ProductMasterRecord["priceEvidence"];
  productSource: ProductMasterRecord["productSource"];
  lastVerifiedAt: string | null;
};

const categoryNameBySlug = new Map(catalogueCategories.map((category) => [category.slug, category.name]));

function getVariantGroup(name: string, category: string): string | null {
  const base = name.replace(/\\s*\\(\\s*\\d+(?:\\.\\d+)?\\s*(?:LTR|L|ML|GM|G|KG|NUMBER)\\.?\\s*\\)\\s*$/i, "")
    .replace(/\\s+\\d+(?:\\.\\d+)?\\s*(?:LTR|L|ML|GM|G|KG|NUMBER)\\.?\\s*$/i, "").trim();
  if (base === name.trim()) return null;
  return category + ":" + base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}


/** Storefront-safe MRP-only catalogue; Hindi fields are populated for every displayed record. */
const productRows: Product[] = awplProducts.flatMap((record) => {
  if (record.mrp === null) return [];
  if (record.category === "wellness" || record.category === "wellroot" || record.category === "agriculture" || record.category === "veterinary" || record.id === "awpl-baby-protein") return [];
  const category = categoryNameBySlug.get(record.category);
  if (!category) return [];

  const generatedNameHi = !record.nameHi?.trim();
  const generatedDescriptionHi = !record.descriptionHi?.trim();
  const nameHi = record.nameHi?.trim() || translateProductNameToHindi(record.name);
  const descriptionHi = record.descriptionHi?.trim() || translateProductDescriptionToHindi(nameHi, record.category, record.packSize ?? "");
  const translationStatus = getTranslationStatus(generatedNameHi || generatedDescriptionHi);
  const enrichment = productEnrichmentGenerated[record.id];
  const fallbackImages = record.image.url && record.image.status !== "MISSING" && record.image.status !== "MISMATCH" ? [record.image.url] : [];

  return [{
    id: record.id,
    name: record.name,
    nameHi,
    translationStatus,
    brand: record.brand ?? null,
    category,
    subcategory: record.subcategory ?? null,
    description: record.description ?? null,
    descriptionHi,
    ingredients: record.ingredients ?? null,
    mrp: record.mrp,
    offerPrice: getOfferPrice(record.mrp),
    qty: record.packSize ?? "",
    image: record.image.url,
    images: enrichment?.images?.length ? enrichment.images : fallbackImages,
    highlights: enrichment?.highlights ?? [],
    directions: enrichment?.directions ?? [],
    specifications: enrichment?.specifications ?? [],
    enrichmentStatus: enrichment?.status ?? "UNVERIFIED",
    variantGroup: getVariantGroup(record.name, record.category),
    variantCount: 1,
    ingredients: enrichment?.ingredients?.length ? enrichment.ingredients : record.ingredients ?? [],
    qty: enrichment?.packSize || record.packSize || "",
    imageStatus: record.image.status,
    status: record.status,
    availability: record.availability,
    priceEvidence: record.priceEvidence,
    productSource: record.productSource,
    lastVerifiedAt: record.lastVerifiedAt,
  }];
});

export const products: Product[] = productRows.map((product) => ({
  ...product,
  variantCount: product.variantGroup ? productRows.filter((candidate) => candidate.variantGroup === product.variantGroup).length : 1,
}));

export const categories = [...catalogueCategoryFilters];
