import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import "./globals.css";

// Manrope (OFL-licentie), lokaal meegeleverd: rustige vormen en mooie cijfers voor het grote getal.
const manrope = localFont({
  src: [
    { path: "./fonts/manrope-latin.woff2", weight: "200 800" },
    { path: "./fonts/manrope-latin-ext.woff2", weight: "200 800" },
  ],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Verwarming",
  description: "Regel de verwarming in huis.",
  applicationName: "Verwarming",
  appleWebApp: { capable: true, title: "Verwarming", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1115" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={`${manrope.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
