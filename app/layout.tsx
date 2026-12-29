import type { Metadata } from "next";
import { Geist, Playfair_Display } from "next/font/google";
import Script from "next/script";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { SITE_NAME } from "@/lib/site";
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
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: "AI-powered trip planning for discovering and refining itineraries.",
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: "AI-powered trip planning for discovering and refining itineraries.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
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
        <Script
          id="remove-extension-hydration-attributes"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (() => {
                const removeInjectedAttributes = (root) => {
                  const elements = root.querySelectorAll("[bis_skin_checked]");
                  for (const element of elements) {
                    element.removeAttribute("bis_skin_checked");
                  }
                  if (root.nodeType === 1 && root.hasAttribute("bis_skin_checked")) {
                    root.removeAttribute("bis_skin_checked");
                  }
                };

                removeInjectedAttributes(document);
                new MutationObserver((mutations) => {
                  for (const mutation of mutations) {
                    if (mutation.type === "attributes" && mutation.attributeName === "bis_skin_checked") {
                      removeInjectedAttributes(mutation.target);
                    }
                    for (const node of mutation.addedNodes) {
                      if (node.nodeType === 1) removeInjectedAttributes(node);
                    }
                  }
                }).observe(document.documentElement, {
                  attributes: true,
                  attributeFilter: ["bis_skin_checked"],
                  childList: true,
                  subtree: true,
                });
              })();
            `,
          }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
