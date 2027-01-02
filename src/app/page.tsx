import { products, categories } from "@/data/products";
import StorefrontClient from "@/components/StorefrontClient";

const INITIAL_PRODUCTS = 12;
const HERO_PRODUCT_COUNT = 5;

const heroProducts = products
  .filter((product) =>
    product.status === "VERIFIED" &&
    product.imageStatus === "VERIFIED" &&
    Boolean(product.image) &&
    Number.isFinite(product.mrp) &&
    product.mrp > 0
  )
  .slice(0, HERO_PRODUCT_COUNT);

export default function HomePage() {
  return (
    <StorefrontClient
      initialProducts={products.slice(0, INITIAL_PRODUCTS)}
      heroProducts={heroProducts}
      productCount={products.length}
      categories={categories}
      showAssembly
    />
  );
}
