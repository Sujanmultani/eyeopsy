import { LegalLayout } from "@/components/layout/LegalLayout";

export const metadata = {
  title: "Shipping & Delivery Policy — EYEOPSY",
  description:
    "Review EYEOPSY's wholesale logistics policies, dispatch schedules, and consignment tracking across India.",
  openGraph: {
    title: "Shipping & Delivery Policy — EYEOPSY",
    description:
      "Review EYEOPSY's wholesale logistics policies, dispatch schedules, and consignment tracking across India.",
    url: "https://eyeopsy.com/shipping-policy",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function ShippingPolicyPage() {
  const toc = [
    { id: "dispatch", title: "Warehouse Dispatch Timelines" },
    { id: "shipping-charges", title: "Shipping Charges & Free Tiers" },
    { id: "tracking", title: "Consignment Tracking" },
    { id: "pincodes", title: "Serviceable Pincodes Across India" },
  ];

  return (
    <LegalLayout
      title="Shipping & Delivery Policy"
      lastUpdated="October 2026"
      toc={toc}
    >
      <section id="dispatch" className="space-y-3">
        <h2 className="text-xl font-bold text-[#002050]">1. Warehouse Dispatch Timelines</h2>
        <p>
          All confirmed orders received before 2:00 PM IST on business days are dispatched
          from our central Gujarat logistics hub within 24 to 48 hours. Orders placed on
          Sundays or national holidays are dispatched on the subsequent business day.
        </p>
      </section>

      <section id="shipping-charges" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">2. Shipping Charges &amp; Free Tiers</h2>
        <p>
          Standard ground freight charges are calculated based on consignment weight and
          destination zone. Orders meeting or exceeding tier threshold benchmarks (or
          qualifying for active distributor promotions) receive 100% complimentary free
          freight.
        </p>
      </section>

      <section id="tracking" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">3. Consignment Tracking</h2>
        <p>
          Upon carrier pickup, automated AWB tracking numbers and transport slip details are
          updated in the Merchant Portal under the specific Order Detail view. Merchants
          also receive real-time dispatch alerts.
        </p>
      </section>

      <section id="pincodes" className="space-y-3 pt-4">
        <h2 className="text-xl font-bold text-[#002050]">4. Serviceable Pincodes Across India</h2>
        <p>
          We deliver to over 19,000 postal pincodes across all Indian states and Union
          Territories through reputed express surface and air logistics carriers.
          Typical delivery duration ranges from 2 to 5 business days depending on
          geography.
        </p>
      </section>
    </LegalLayout>
  );
}
