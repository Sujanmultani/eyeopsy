import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Merchant Sign In — EYEOPSY Portal",
  description:
    "Sign in to access wholesale optical dispensary ordering, automated GST invoices, and shipment tracking.",
  openGraph: {
    title: "Merchant Sign In — EYEOPSY Portal",
    description:
      "Sign in to access wholesale optical dispensary ordering, automated GST invoices, and shipment tracking.",
    url: "https://eyeopsy.com/login",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
