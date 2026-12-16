import type { Metadata, Viewport } from "next";
import PwaInstallButton from "../components/pwa-install-button";
import GlobalBackButton from "../components/global-back-button";
import "./globals.css";

const siteUrl = "https://my-ice-cream-alpha.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MY SHOP | Shop Management, Billing & Customer History",
    template: "%s | MY SHOP"
  },
  description: "Register your business, manage customer records, create bills and send them on WhatsApp with MY SHOP.",
  applicationName: "MY SHOP",
  keywords: [
    "MY SHOP",
    "my ice cream",
    "ice cream",
    "ice cream shop",
    "ice cream shops near me",
    "near me ice cream shop",
    "local ice cream shop",
    "local ice cream shops",
    "Nalasopara ice cream shop",
    "ice cream shop in Nalasopara",
    "Vasai Virar ice cream shop",
    "ice cream shop in Vasai Virar",
    "Mumbai ice cream shop",
    "ice cream shop in Mumbai",
    "Maharashtra ice cream shop",
    "ice cream shop in Maharashtra",
    "Zara Ice Cream Shop",
    "kulfi",
    "ice cream products",
    "ice cream cones",
    "family ice cream packs",
    "ice cream offers",
    "ice cream shop online",
    "shop registration",
    "register ice cream shop"
  ],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MY SHOP"
  },
  icons: {
    icon: "/my-ice-cream-app.svg",
    apple: "/my-ice-cream-app.svg"
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "MY SHOP",
    title: "MY SHOP | Discover Local Ice Cream Shops, Kulfi & Treats",
    description: "Manage your shop, customer bills and purchase history with MY SHOP."
  },
  twitter: {
    card: "summary",
    title: "MY SHOP | Discover Local Ice Cream Shops",
    description: "Find local ice cream shops, kulfi, cones, family packs and offers."
  },
  verification: {
    google: "Isof27UWPVj_BNN0jVE_U6wP6ywM_ojnYi43v3uhKlI"
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  }
};

export const viewport: Viewport = {
  themeColor: "#fff7ed",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaInstallButton />
        <GlobalBackButton />
      </body>
    </html>
  );
}
