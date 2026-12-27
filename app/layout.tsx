import type React from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { WorldTransitionProvider } from "@/components/transition/WorldTransition";
import { site } from "@/lib/content";

// Served from this site. While one is on its way the text shows in a system font stretched
// to the same size, so nothing moves when it lands. Not preloaded: on a slow phone that
// held back the first paint.
const display = localFont({
  src: [
    { path: "../node_modules/@fontsource/shippori-mincho/files/shippori-mincho-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/shippori-mincho/files/shippori-mincho-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--font-display",
  preload: false,
  adjustFontFallback: "Times New Roman",
});
const sans = localFont({
  src: [
    { path: "../node_modules/@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-sans",
  preload: false,
  adjustFontFallback: "Arial",
});
const mono = localFont({
  src: "../node_modules/@fontsource/fragment-mono/files/fragment-mono-latin-400-normal.woff2",
  weight: "400",
  variable: "--font-mono",
  preload: false,
  adjustFontFallback: false,
});

const title = "Bassey Duke | AI-focused Senior Software Engineer";
const description =
  "Senior software engineer in New York building AI features and production systems with TypeScript, React, Node.js, and AWS. Photographer on the side.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  icons: {
    icon: [
      // The ?v= makes browsers drop the old icon they saved.
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=2", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180" }],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title,
    description,
    url: site.url,
    siteName: "Bassey Duke",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Bassey Duke, senior software engineer and photographer in New York" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};

export const viewport: Viewport = {
  themeColor: "#E3E4E2",
};

// Runs before first paint. Marks a session's first page load so the home page can play
// its intro. Landing anywhere else uses the turn up, so going home later never plays it.
const introScript = `(function(){var d=document.documentElement;d.setAttribute("data-js","");var first=true;try{first=!sessionStorage.getItem("bd-intro");sessionStorage.setItem("bd-intro","1")}catch(e){}if(first&&location.pathname==="/")d.setAttribute("data-intro","")})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:text-ink focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <WorldTransitionProvider>{children}</WorldTransitionProvider>
      </body>
    </html>
  );
}
