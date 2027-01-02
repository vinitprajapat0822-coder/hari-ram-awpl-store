"use client";

import Navbar from "@/components/Navbar";
import AccountSidebarDrawer from "@/components/nav/AccountSidebarDrawer";
import StartupGlowOverlay from "@/components/ui/StartupGlowOverlay";
import BrandNavigationLoader from "@/components/nav/BrandNavigationLoader";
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
