import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
export const metadata: Metadata = { title: "Terms of Use | HariRam AWPL Hub", description: "Terms for using the independent HariRam AWPL product catalogue and enquiry storefront." };
export default function TermsPage() { return <LegalPage kind="terms" />; }
