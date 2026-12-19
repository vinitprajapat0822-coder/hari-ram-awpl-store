import type { Metadata } from "next";
import StoreFinderClient from "@/components/StoreFinderClient";

export const metadata: Metadata = {
  title: "Find a Store | Hari Ram AWPL Store",
  description:
    "Check the readiness of verified store locations, stock, opening hours and order capacity for Hari Ram AWPL Store.",
};

export default function StoresPage() {
  return <StoreFinderClient />;
}
