import { LegalLayout } from "@/components/layout/LegalLayout";

export const metadata = {
  title: "Privacy Policy — EYEOPSY",
  description:
    "Learn how EYEOPSY handles and protects your commercial data, KYC verification documents, and optical account records.",
  openGraph: {
    title: "Privacy Policy — EYEOPSY",
    description:
      "Learn how EYEOPSY handles and protects your commercial data, KYC verification documents, and optical account records.",
    url: "https://eyeopsy.com/privacy",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function PrivacyPage() {
  const toc = [
    { id: "collection", title: "Information We Collect" },
    { id: "use", title: "How We Use Information" },
    { id: "documents", title: "Document Security & KYC Data" },
    { id: "third-parties", title: "Third-Party Service Providers" },
    { id: "rights", title: "Your Rights & Contact" },
  ];

  return (
    <LegalLayout title="Privacy Policy" lastUpdated="October 2026" toc={toc}>
      <section id="collection" className="space-y-3">
        <h2 className="text-xl font-bold text-[#002050]">1. Information We Collect</h2>
        <p>
          We collect personal and commercial information necessary to operate a secure B2B
          optical supply network. This includes business name, GST certificate, trade
          license, phone numbers, email addresses, delivery locations, and authorized
          signatory KYC identification.
        </p>
      </section>

      <section id="use" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">2. How We Use Information</h2>
        <p>
          Collected data is used exclusively to verify merchant identity, process and
          fulfill purchase orders, issue GST tax invoices, provide shipment tracking
          notifications, and prevent unauthorized portal access.
        </p>
      </section>

      <section id="documents" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">3. Document Security &amp; KYC Data</h2>
        <p>
          All uploaded KYC documents (PAN, GST, Shop Acts) are stored in private,
          encrypted storage buckets with role-based access control. They are never indexed
          by public search engines or made accessible via unauthenticated URLs.
        </p>
      </section>

      <section id="third-parties" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">4. Third-Party Service Providers</h2>
        <p>
          We partner with certified payment gateways (Razorpay) and logistics partners to
          process transactions and deliver consignments. These partners are bound by strict
          data confidentiality obligations.
        </p>
      </section>

      <section id="rights" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">5. Your Rights &amp; Contact</h2>
        <p>
          Merchants may review or request updates to their profile records by contacting
          our compliance officer at eye.opsycare@gmail.com.
        </p>
      </section>
    </LegalLayout>
  );
}
