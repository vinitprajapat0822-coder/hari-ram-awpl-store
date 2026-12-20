import type { Metadata } from "next";
import SellerStockReviewPreview from "@/components/SellerStockReviewPreview";

export const metadata: Metadata = {
  title: "Stock Review Preview | Hari Ram AWPL Store",
  description: "A synthetic seller stock-confirmation and order-decision preview. Not a live inventory or order system.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SellerStockReviewPreviewPage() {
  return <SellerStockReviewPreview />;
}
