import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Behind The Wall — Blind Dating Pods",
  description:
    "A Love Is Blind-inspired blind dating experience. No photos, no swiping — just your first name, age, city, and real conversation behind the wall.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#08070b] text-[#f5efe6] antialiased selection:bg-[#d4af37]/30 selection:text-[#fff6d6]">
        {children}
      </body>
    </html>
  );
}
