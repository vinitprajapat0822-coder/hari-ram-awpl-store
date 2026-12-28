import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import "@zakisheriff/liquid-glass/styles.css";
import "./liquid-glass-theme.css";
import "./responsive-experience.css";
import "./settings-accessibility.css";
import StoreHydration from "@/components/StoreHydration";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import AuthGateProvider from "@/components/auth/AuthGateProvider";
import AuthRouteGate from "@/components/auth/AuthRouteGate";
import GlobalChrome from "@/components/nav/GlobalChrome";
import AppUpdateBanner from "@/components/AppUpdateBanner";
import NetworkRecoveryCenter from "@/components/NetworkRecoveryCenter";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: true });
// Hindi glyphs load on demand; avoid preloading a second font for the default English view.
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-devanagari", display: "swap", preload: false });

// Static export emits English metadata. The in-page language toggle updates document.lang.
// Both descriptions are retained here; GitHub Pages serves the English static metadata.
export const metadataDescriptions = {
  en: "Explore the HariRam AWPL Hub product catalogue, review listed MRP and pack sizes, and send an order enquiry on WhatsApp.",
  hi: "HariRam AWPL Hub उत्पाद कैटलॉग देखें, सूचीबद्ध एमआरपी और पैक आकार जाँचें तथा WhatsApp पर ऑर्डर पूछताछ भेजें।",
} as const;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0D4C3C",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/"),
  alternates: { canonical: "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/" },
  title: "HariRam AWPL Hub | Everyday Essentials",
  description: metadataDescriptions.en,
  applicationName: "HariRam AWPL Hub",
  icons: {
    icon: [
      { url: "favicon.svg", type: "image/svg+xml" },
      { url: "favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "favicon-16x16.png", type: "image/png", sizes: "16x16" },
    ],
    apple: "apple-touch-icon.png",
  },
  manifest: "site.webmanifest",
  openGraph: {
    title: "HariRam AWPL Hub",
    description: "A clearer, calmer way to explore the AWPL catalogue.",
    type: "website",
    url: "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/",
  },
};

const basePath = "/hari-ram-awpl-store";


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style id="startup-splash-session-style" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              const reduceMotion = window.localStorage.getItem("hr-reduced-motion") === "true";
              document.documentElement.dataset.reducedMotion = String(reduceMotion);
              const key = "hari-ram-startup-glow-seen-v3";
              const show = window.sessionStorage.getItem(key) !== "1";
              window.__hariramShowStartupSplash = show;
              if (show) window.sessionStorage.setItem(key, "1");
              else document.getElementById("startup-splash-session-style")?.sheet?.insertRule(".startup-glow-overlay{display:none!important}", 0);
            } catch {
              window.__hariramShowStartupSplash = false;
              document.getElementById("startup-splash-session-style")?.sheet?.insertRule(".startup-glow-overlay{display:none!important}", 0);
            }`,
          }}
        />
        <link rel="preconnect" href="https://awpl-kycdocs.s3.ap-south-1.amazonaws.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://awpl-kycdocs.s3.ap-south-1.amazonaws.com" />
      </head>
      <body className={`${inter.variable} ${devanagari.variable}`}>
        <svg
          aria-hidden="true"
          className="crystal-refraction-defs"
          width="0"
          height="0"
          focusable="false"
        >
          <defs>
            <filter
              id="hari-ram-crystal-refraction"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.008 0.012"
                numOctaves="2"
                seed="7"
                result="crystalNoise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="crystalNoise"
                scale="3.5"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
        <div
          className="ambient-backdrop"
          style={{ backgroundImage: `url("${basePath}/midnight-teal-backdrop.svg")` }}
          aria-hidden="true"
        />
        <LanguageProvider>
          <AuthGateProvider>
            <StoreHydration />
            <GlobalChrome />
            <AppUpdateBanner />
            <NetworkRecoveryCenter />
            <AuthRouteGate>{children}</AuthRouteGate>
          </AuthGateProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
