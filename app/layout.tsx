import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "稚内珪藻土 — Wakkanai Diatomite",
  description: "Generative art system simulating 12 million years of Wakkanai diatomite formation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full">
      <body className="h-full bg-black overflow-hidden">{children}</body>
    </html>
  );
}
