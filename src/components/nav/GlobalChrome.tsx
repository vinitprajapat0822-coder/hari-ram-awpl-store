"use client";

import Navbar from "@/components/Navbar";
import AccountSidebarDrawer from "@/components/nav/AccountSidebarDrawer";
import FloatingGlassNav from "@/components/nav/FloatingGlassNav";
import StartupGlowOverlay from "@/components/ui/StartupGlowOverlay";

export default function GlobalChrome() {
  return (
    <>
      <Navbar />
      <AccountSidebarDrawer />
      <FloatingGlassNav />
      <StartupGlowOverlay />
    </>
  );
}
