import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { rootMetadata } from "@/lib/seo";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

// M1.5G: shared by every route, the 404s included (lib/seo.ts): title template, author, and robots by build stage.
export const metadata: Metadata = rootMetadata();

export const viewport: Viewport = {
  themeColor: "#07080a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={outfit.variable}>
      <body>{children}</body>
    </html>
  );
}
