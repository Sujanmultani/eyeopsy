import { LegalLayout } from "@/components/layout/LegalLayout";

export const metadata = {
  title: "Refund & Cancellation Policy — EYEOPSY",
  description:
    "Review EYEOPSY's policies on order cancellations, transit damages, and refund timelines for wholesale optical orders.",
  openGraph: {
    title: "Refund & Cancellation Policy — EYEOPSY",
    description:
      "Review EYEOPSY's policies on order cancellations, transit damages, and refund timelines for wholesale optical orders.",
    url: "https://eyeopsy.com/refund-policy",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function RefundPolicyPage() {
  const toc = [
    { id: "eligibility", title: "Cancellation Eligibility" },
    { id: "damaged", title: "Damaged or Tampered Consignments" },
    { id: "inspection", title: "Inspection & Replacement Protocol" },
    { id: "refund-process", title: "Refund Processing Timelines" },
  ];

  return (
    <LegalLayout
      title="Refund & Cancellation Policy"
      lastUpdated="October 2026"
      toc={toc}
    >
      <section id="eligibility" className="space-y-3">
        <h2 className="text-xl font-bold text-[#002050]">1. Cancellation Eligibility</h2>
        <p>
          Bulk orders placed via the Merchant Portal may be cancelled within 2 hours of
          placement, provided the consignment has not entered the &ldquo;Packed&rdquo; or
          &ldquo;Shipped&rdquo; stage. Once packaged with dedicated tax invoice seals,
          orders cannot be cancelled.
        </p>
      </section>

      <section id="damaged" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">2. Damaged or Tampered Consignments</h2>
        <p>
          In the rare event of transit damage or broken bottle seals, the merchant must
          photograph the outer carton and damaged units within 48 hours of carrier
          delivery and submit a ticket via the Merchant Portal or email
          eye.opsycare@gmail.com.
        </p>
      </section>

      <section id="inspection" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">3. Inspection &amp; Replacement Protocol</h2>
        <p>
          Our quality assurance team evaluates photographic evidence within 24 hours. Upon
          verification, EYEOPSY dispatches replacement units immediately via priority air
          courier at no additional charge to the dispensary.
        </p>
      </section>

      <section id="refund-process" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">4. Refund Processing Timelines</h2>
        <p>
          Approved monetary refunds are processed directly to the original bank account or
          payment instrument within 5 to 7 business days, accompanied by a formal credit
          note reflecting GST adjustments.
        </p>
      </section>
    </LegalLayout>
  );
}
