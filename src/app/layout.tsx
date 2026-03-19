import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AppLayout } from "@/components/layout/app-layout";

export const metadata: Metadata = {
  title: "AgenticVault — Agentic Spending Monitor",
  description:
    "Track and authorize agentic spending across chains. Ledger-secured.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans">
        <Providers>
          <AppLayout>{children}</AppLayout>
        </Providers>
      </body>
    </html>
  );
}
