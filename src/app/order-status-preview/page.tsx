import type { Metadata } from "next";
import CustomerStatusPreview from "@/components/CustomerStatusPreview";

export const metadata: Metadata = {
  title: "Customer Status Preview | Hari Ram AWPL Store",
  description: "A synthetic, read-only preview of a customer request status timeline.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CustomerStatusPreviewPage() {
  return <CustomerStatusPreview />;
}
