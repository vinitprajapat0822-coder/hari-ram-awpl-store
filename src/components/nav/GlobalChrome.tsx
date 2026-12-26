"use client";

import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import StartupGlowOverlay from "@/components/ui/StartupGlowOverlay";
import BrandNavigationLoader from "@/components/nav/BrandNavigationLoader";

const AccountSidebarDrawer = dynamic(() => import("@/components/nav/AccountSidebarDrawer"), { ssr: false });
import FloatingGlassNav from "@/components/nav/FloatingGlassNav";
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
