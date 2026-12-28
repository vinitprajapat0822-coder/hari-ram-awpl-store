import type { Metadata } from "next";
import HelpCenterPage from "@/components/support/HelpCenterPage";
export const metadata: Metadata = { title: "Help Center | HariRam AWPL Hub", description: "Help topics, feedback and a privacy-filtered local issue report." };
export default function HelpPage() { return <HelpCenterPage />; }
