
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { ThemeProvider } from "@/providers/ThemeProvider";
import { ThemeColorSync } from "@/components/layout/ThemeColorSync";
import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_SHORT_NAME,
} from "@/lib/constants";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL;

if (!APP_URL) {
  throw new Error(
    "NEXT_PUBLIC_APP_URL is missing. Set it in .env.local or in your deployment environment."
  );
}

const metadataBase = new URL(APP_URL);

export const metadata: Metadata = {
  metadataBase,

  title: {
    default: APP_NAME,
    template: `%s | ${APP_SHORT_NAME}`,
  },

  description: APP_DESCRIPTION,
  applicationName: APP_NAME,

  manifest: "/manifest.webmanifest",

  formatDetection: {
    telephone: false,
  },

  icons: {
    icon: "/favicon.ico",
    apple: "/logo/logo-blue.png",
  },

  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
    url: metadataBase,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F766E",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({
  children,
}: RootLayoutProps) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans`}
      >
        <ThemeProvider>
          {children}
          <ThemeColorSync />
        </ThemeProvider>
      </body>
    </html>
  );
}
