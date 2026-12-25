const HOME_IMAGE_ASSETS: Record<string, string> = {
  "/_T51211_960923.jpg": "/hari-ram-awpl-store/home-products/hairdoc-oil.webp",
  "/_T5011.jpeg": "/hari-ram-awpl-store/home-products/dentodoc-cream.webp",
  "/_T16122_756881.jpg": "/hari-ram-awpl-store/home-products/jeeveda-rice-bran-oil-2l.webp",
  "/_T16222_417330.jpg": "/hari-ram-awpl-store/home-products/jeeveda-rice-bran-oil-5l.webp",
};

/** Use small, build-generated WebP copies for the first visible catalogue images. */
export function getHomeProductImage(image: string | null | undefined): string | null {
  if (!image) return null;
  const path = image.split("?")[0];
  const match = Object.entries(HOME_IMAGE_ASSETS).find(([sourcePath]) => path.endsWith(sourcePath));
  return match?.[1] ?? image;
}
