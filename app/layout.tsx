import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Vendored so the build never depends on a font CDN being reachable.
const archivo = localFont({
  src: "./fonts/archivo-100-900.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62.5% 125%" }],
});

const spectral = localFont({
  variable: "--font-spectral",
  display: "swap",
  src: [
    { path: "./fonts/spectral-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/spectral-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/spectral-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/spectral-600.woff2", weight: "600", style: "normal" },
  ],
});

// Vercel sets this at build time. Once a custom domain is the production
// domain, the next deploy picks it up and the share images follow.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const description =
  "What El Niño actually is, told with a globe you can spin, a slice of ocean that moves as you read, and today's live NOAA data.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "The Pacific seesaw",
  description,
  openGraph: {
    title: "The Pacific seesaw",
    description,
    type: "article",
    siteName: "The Pacific seesaw",
    locale: "en_GB",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Pacific seesaw",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf7e6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${archivo.variable} ${spectral.variable} antialiased`}>{children}</body>
    </html>
  );
}
