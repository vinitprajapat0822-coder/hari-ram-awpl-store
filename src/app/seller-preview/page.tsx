import type { Metadata } from "next";
import SellerWorkspacePreview from "@/components/SellerWorkspacePreview";

export const metadata: Metadata = {
  title: "Seller Workspace Preview | Hari Ram AWPL Store",
  description: "A read-only seller workspace interface prototype using synthetic sample requests only.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SellerPreviewPage() {
  return <SellerWorkspacePreview />;
}
