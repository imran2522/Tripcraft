import type { Metadata } from "next";
import Script from "next/script";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "TripCraft",
    template: "%s | TripCraft",
  },
  description: "AI-powered trip planning for discovering and refining itineraries.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <Script
          id="strip-browser-extension-attributes"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function () {
              var clean = function (root) {
                if (!root || !root.querySelectorAll) return;
                var nodes = [root].concat(Array.prototype.slice.call(root.querySelectorAll("*")));
                nodes.forEach(function (node) {
                  Array.prototype.slice.call(node.attributes || []).forEach(function (attribute) {
                    if (attribute.name.indexOf("bis_") === 0 || attribute.name.indexOf("__processed_") === 0) {
                      node.removeAttribute(attribute.name);
                    }
                  });
                });
              };
              clean(document.documentElement);
              if (typeof MutationObserver !== "undefined") {
                var observer = new MutationObserver(function (mutations) {
                  mutations.forEach(function (mutation) {
                    if (mutation.type === "attributes") {
                      var name = mutation.attributeName || "";
                      if (name.indexOf("bis_") === 0 || name.indexOf("__processed_") === 0) {
                        mutation.target.removeAttribute(name);
                      }
                    } else if (mutation.type === "childList") {
                      mutation.addedNodes.forEach(clean);
                    }
                  });
                });
                observer.observe(document.documentElement, {
                  attributes: true,
                  childList: true,
                  subtree: true
                });
              }
            })();`,
          }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
