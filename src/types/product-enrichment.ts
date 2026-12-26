export type ProductEnrichmentStatus = "VERIFIED" | "PARTIAL" | "UNVERIFIED";
export type ProductSpecification = { label: string; value: string };
export type ProductEnrichment = {
 images: string[]; highlights: string[]; ingredients: string[]; directions: string[];
 packSize: string | null; specifications: ProductSpecification[];
 sourceUrl: string | null; verifiedAt: string | null; status: ProductEnrichmentStatus;
};
