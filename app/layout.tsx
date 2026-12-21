import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes,Dancing_Script } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-serif" });
const script = Dancing_Script({ subsets: ["latin"], weight: "700", variable: "--font-script" });

export const metadata: Metadata = {
  title: "Anushiya's Little Wishbook ♡",
  description: "A little place for all the things your heart desires.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${script.variable}`}>{children}</body>
    </html>
  );
}
