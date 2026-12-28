import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
export const metadata: Metadata = { title: "Third-Party Licenses | HariRam AWPL Hub", description: "Primary runtime dependency licence notices." };
export default function LicensesPage() { return <LegalPage kind="licenses" />; }
