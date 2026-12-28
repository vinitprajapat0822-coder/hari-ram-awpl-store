import type { Metadata } from "next";
import SettingsHub from "@/components/settings/SettingsHub";
export const metadata: Metadata = { title: "Settings & App Info | HariRam AWPL Hub", description: "Account, language, accessibility, offline catalogue and app information." };
export default function SettingsPage() { return <SettingsHub />; }
