"use client";

import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import BrandNavigationLoader from "@/components/nav/BrandNavigationLoader";

const AccountSidebarDrawer = dynamic(() => import("@/components/nav/AccountSidebarDrawer"), { ssr: false });
import FloatingGlassNav from "@/components/nav/FloatingGlassNav";
const StartupGlowOverlay = dynamic(() => import("@/components/ui/StartupGlowOverlay"), { ssr: false });

export default function GlobalChrome() {
  return (
    <>
      <Navbar />
      <AccountSidebarDrawer />
      <FloatingGlassNav />
      <BrandNavigationLoader />
      <StartupGlowOverlay />
    </>
  );
}
