import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
export const metadata: Metadata = { title: "Privacy Policy | HariRam AWPL Hub", description: "Privacy and data-use information for HariRam AWPL Hub." };
export default function PrivacyPage() { return <LegalPage kind="privacy" />; }
