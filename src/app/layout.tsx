import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EYEOPSY — Optical Care Commerce",
  description: "B2B Optical supply chain platform — Care for Your Vision",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-[#F26A21]/20 selection:text-[#0B2A5B]">
        {children}
      </body>
    </html>
  );
}
