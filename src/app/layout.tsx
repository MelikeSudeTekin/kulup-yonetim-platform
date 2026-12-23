import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kampüs Etkileşim ve Kulüp Yönetim Platformu",
  description:
    "Üniversite kulüpleri ile öğrencileri tek bir dijital platformda buluşturan web uygulaması.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
