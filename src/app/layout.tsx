import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RecipeStrip - Strip the garbage. Keep the recipe.",
  description: "Paste any recipe URL and get just the ingredients and instructions. No ads, no life stories, no bloat.",
  keywords: ["recipe", "cooking", "food", "no ads", "clean recipe", "recipe extractor"],
  openGraph: {
    title: "RecipeStrip",
    description: "Strip the garbage. Keep the recipe.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geist.className} antialiased`}>
        {children}
      </body>
    </html>
  );
}
