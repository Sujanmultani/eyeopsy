import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us — EYEOPSY B2B Optical Support",
  description:
    "Connect with the EYEOPSY optical team for dispensary wholesale partnerships, sample inquiries, or logistics assistance.",
  openGraph: {
    title: "Contact Us — EYEOPSY B2B Optical Support",
    description:
      "Connect with the EYEOPSY optical team for dispensary wholesale partnerships, sample inquiries, or logistics assistance.",
    url: "https://eyeopsy.com/contact",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
