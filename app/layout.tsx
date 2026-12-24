import type { Metadata } from "next";
import { Geist, Playfair_Display } from "next/font/google";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-trip-sans",
});

const serif = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-trip-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.NODE_ENV === "development"
        ? "http://localhost:3000"
        : "https://tripcraft-new.vercel.app"),
  ),
  title: {
    default: "TripCraft",
    template: "%s | TripCraft",
  },
  description: "AI-powered trip planning for discovering and refining itineraries.",
  openGraph: {
    siteName: "Tripcraft",
    title: "TripCraft",
    description: "AI-powered trip planning for discovering and refining itineraries.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TripCraft",
    description: "AI-powered trip planning for discovering and refining itineraries.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
