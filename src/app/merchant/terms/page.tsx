import { LegalLayout, TocItem } from "@/components/layout/LegalLayout";

export const metadata = {
  title: "LENZGLOW Merchant Terms & Conditions — EYEOPSY",
  description:
    "Merchant terms and conditions governing wholesale, bulk supply, advance payment, and customized orders for LENZGLOW products by EYEOPSY.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MerchantTermsPage() {
  const toc: TocItem[] = [
    { id: "intro", title: "Introduction & Acceptance" },
    { id: "registration", title: "Merchant Registration & Verification" },
    { id: "product-ordering", title: "Product & Ordering Policy" },
    { id: "payment", title: "Payment Terms & Advance Policy" },
    { id: "customized", title: "Customized Orders & Cancellation" },
    { id: "dispatch", title: "Order Preparation & Dispatch" },
    { id: "shipping", title: "Shipping & Delivery Policy" },
    { id: "damages", title: "Damaged, Defective or Incorrect" },
    { id: "quality-storage", title: "Product Quality & Storage" },
    { id: "pricing-resale", title: "Pricing & Resale Responsibilities" },
    { id: "offers", title: "Offers & Merchant Benefits" },
    { id: "suspension", title: "Account Suspension & Termination" },
    { id: "liability", title: "Limitation of Liability & Force Majeure" },
    { id: "governing-law", title: "Governing Law & Dispute Resolution" },
    { id: "general", title: "General Terms" },
    { id: "contact", title: "Contact & Business Support" },
  ];

  return (
    <LegalLayout
      title="LENZGLOW – Merchant Terms & Conditions"
      lastUpdated="10 November 2026"
      toc={toc}
    >
      {/* Scope Notice */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 not-prose mb-6">
        <span className="font-bold uppercase tracking-wider block mb-1">
          Merchant Portal Notice
        </span>
        <span>
          These Merchant Terms &amp; Conditions apply exclusively to B2B, wholesale and bulk purchase transactions for LENZGLOW products supplied by EYEOPSY. Displayed at the LENZGLOW Merchant Portal.
        </span>
      </div>

      {/* Metadata Card */}
      <div className="p-4 rounded-xl bg-slate-50 border border-[#E4E8EF] text-xs font-mono space-y-1 text-[#44546C] not-prose mb-8">
        <div><strong>Product Brand:</strong> LENZGLOW</div>
        <div><strong>Legal Business Name:</strong> EYEOPSY</div>
        <div><strong>Business Type:</strong> B2B – Wholesale &amp; Bulk Supply</div>
        <div><strong>Official Website:</strong> https://eyeopsy.com</div>
        <div><strong>Customer Support:</strong> eyeopsysupport@gmail.com</div>
        <div><strong>Contact:</strong> +91 9909934786</div>
        <div><strong>Business Hours:</strong> Monday – Saturday, 8:30 AM – 8:30 PM (IST)</div>
        <div><strong>Effective Date:</strong> 10 November 2026 | <strong>Version:</strong> 1.0</div>
      </div>

      {/* 1. INTRODUCTION & ACCEPTANCE */}
      <section id="intro" className="space-y-3 pt-2">
        <h2 className="text-xl font-bold text-[#002050]">1. Introduction &amp; Acceptance</h2>
        <p className="text-xs sm:text-sm">
          These Merchant Terms &amp; Conditions govern all wholesale, bulk purchase and business-to-business transactions involving LENZGLOW products supplied by EYEOPSY.
        </p>
        <p className="text-xs sm:text-sm">
          By registering as a merchant, requesting a quotation, placing an order or making payment, the merchant acknowledges and agrees to these terms.
        </p>
        <p className="text-xs sm:text-sm">
          These terms apply exclusively to LENZGLOW merchant transactions and are separate from EYEOPSY’s general customer Terms &amp; Conditions.
        </p>
      </section>

      {/* 2. REGISTRATION */}
      <section id="registration" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">2. Merchant Registration &amp; Verification</h2>
        <p className="text-xs sm:text-sm">2.1 Merchants may be required to provide:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Business or optical store name.</li>
          <li>Owner’s or authorized representative’s name.</li>
          <li>Mobile number and email address.</li>
          <li>Complete business address.</li>
          <li>GSTIN, where applicable.</li>
          <li>Other business verification documents requested by EYEOPSY.</li>
        </ul>
        <p className="text-xs sm:text-sm">2.2 Merchants must provide accurate and valid business information.</p>
        <p className="text-xs sm:text-sm">2.3 EYEOPSY reserves the right to verify, approve, reject or suspend merchant accounts.</p>
        <p className="text-xs sm:text-sm">2.4 Merchant login credentials must remain confidential. Merchants are responsible for all activities conducted through their accounts.</p>
      </section>

      {/* 3. PRODUCT & ORDERING */}
      <section id="product-ordering" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">3. Product &amp; Ordering Policy</h2>
        <p className="text-xs sm:text-sm">3.1 LENZGLOW products may be offered in different pack sizes, variants, packaging options and quantities.</p>
        <p className="text-xs sm:text-sm">3.2 Product availability and specifications are subject to the latest approved product catalogue and price list.</p>
        <p className="text-xs sm:text-sm">3.3 Merchants must verify the following before placing an order:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Product name and variant.</li>
          <li>Pack size.</li>
          <li>Quantity.</li>
          <li>Customization requirements.</li>
          <li>Packaging and label specifications.</li>
          <li>Delivery and billing information.</li>
        </ul>
        <p className="text-xs sm:text-sm">3.4 Orders are subject to stock availability and confirmation by EYEOPSY.</p>
        <p className="text-xs sm:text-sm">3.5 Any customization, special packaging, private labelling or bulk requirement must be approved by EYEOPSY before order confirmation.</p>
      </section>

      {/* 4. PAYMENT TERMS */}
      <section id="payment" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">4. Payment Terms &amp; Order Processing</h2>

        <h3 className="text-base font-bold text-[#002050]">4.1 Advance Payment Policy</h3>
        <p className="text-xs sm:text-sm font-semibold text-[#002050]">EYEOPSY accepts prepaid orders only.</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Full payment must be received before order processing begins.</li>
          <li>An order will not be processed until payment confirmation is successfully received and verified by EYEOPSY.</li>
          <li>Sharing a payment screenshot or transaction reference alone does not constitute payment confirmation.</li>
          <li>Order preparation timelines will commence only after payment confirmation and finalization of order specifications.</li>
          <li>Orders with pending, failed or unverified payments will remain on hold.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">4.2 Payment Verification</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY reserves the right to verify payment transactions before accepting or processing an order. Any payment discrepancy must be resolved before order preparation begins.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">4.3 Pricing &amp; Taxes</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Merchant prices shall be communicated through the applicable wholesale price list or approved quotation.</li>
          <li>Prices are subject to revision.</li>
          <li>Applicable GST shall be charged as per prevailing tax requirements.</li>
          <li>Unless expressly stated otherwise, merchant prices exclude GST, transportation and freight charges.</li>
          <li>Applicable terms and conditions shall apply to all quotations and price lists.</li>
        </ul>
      </section>

      {/* 5. CUSTOMIZED ORDERS */}
      <section id="customized" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">5. Customized Orders – Cancellation &amp; Refund Policy</h2>

        <h3 className="text-base font-bold text-[#002050]">5.1 Customized Order Definition</h3>
        <p className="text-xs sm:text-sm">Customized orders include, but are not limited to:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Custom labels and stickers.</li>
          <li>Customized packaging.</li>
          <li>Merchant-specific branding.</li>
          <li>Special product configurations.</li>
          <li>Customized bulk quantities.</li>
          <li>Special manufacturing or preparation requests.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.2 No Cancellation After Processing Begins</h3>
        <p className="text-xs sm:text-sm">
          Once preparation or processing of a customized order has started, the order cannot be cancelled. Merchants acknowledge that customized orders involve dedicated preparation, materials, labour and resources. Accordingly:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Cancellation requests will not be accepted after customized order preparation has commenced.</li>
          <li>No refund will be provided for customized orders once preparation or processing has started.</li>
          <li>Changes to specifications may not be accepted after preparation begins.</li>
          <li>Any approved modification before preparation begins is subject to EYEOPSY’s written confirmation and any applicable additional charges.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.3 Standard Orders</h3>
        <p className="text-xs sm:text-sm">
          Cancellation requests for standard, non-customized orders may be considered only before order preparation or processing begins. Approval is entirely subject to EYEOPSY’s confirmation.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.4 Exceptions</h3>
        <p className="text-xs sm:text-sm">
          Nothing in this policy limits a merchant’s rights or remedies where a refund or replacement is required under applicable law, or where EYEOPSY confirms a genuine supply or manufacturing error.
        </p>
      </section>

      {/* 6. ORDER PREPARATION & DISPATCH */}
      <section id="dispatch" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">6. Order Preparation &amp; Dispatch</h2>
        <p className="text-xs sm:text-sm">6.1 Order preparation begins after:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Full payment confirmation.</li>
          <li>Final order verification.</li>
          <li>Confirmation of product specifications.</li>
          <li>Approval of customization details, where applicable.</li>
        </ul>
        <p className="text-xs sm:text-sm">6.2 Preparation and dispatch timelines depend on product availability, order quantity and customization requirements.</p>
        <p className="text-xs sm:text-sm">6.3 Estimated dispatch timelines will be communicated wherever possible.</p>
        <p className="text-xs sm:text-sm">6.4 Dispatch confirmation will be shared through available communication channels.</p>
        <p className="text-xs sm:text-sm">6.5 EYEOPSY reserves the right to inform merchants of delays caused by production, stock availability or unforeseen operational circumstances.</p>
      </section>

      {/* 7. SHIPPING & DELIVERY */}
      <section id="shipping" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">7. Shipping &amp; Delivery Policy</h2>
        <p className="text-xs sm:text-sm">7.1 Orders will be shipped through available logistics and courier partners.</p>
        <p className="text-xs sm:text-sm">7.2 Transportation and freight charges shall be communicated separately or included in the applicable quotation.</p>
        <p className="text-xs sm:text-sm">7.3 Delivery timelines are estimates and may vary according to destination and courier operations.</p>
        <p className="text-xs sm:text-sm">7.4 Merchants must provide accurate delivery addresses and contact information.</p>
        <p className="text-xs sm:text-sm">7.5 Merchants should inspect the shipment upon receipt and report transit damage, shortages or incorrect deliveries promptly.</p>
        <p className="text-xs sm:text-sm">7.6 EYEOPSY shall assist in coordinating eligible shipping claims with the relevant logistics provider.</p>
      </section>

      {/* 8. DAMAGED, DEFECTIVE */}
      <section id="damages" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">8. Damaged, Defective or Incorrect Products</h2>
        <p className="text-xs sm:text-sm">8.1 Merchants must notify EYEOPSY promptly after receiving damaged, defective or incorrect products.</p>
        <p className="text-xs sm:text-sm">8.2 Supporting evidence may include:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Complete unboxing video.</li>
          <li>Photographs of the outer packaging.</li>
          <li>Photographs of the affected products.</li>
          <li>Order number and invoice details.</li>
          <li>Description of the issue.</li>
        </ul>
        <p className="text-xs sm:text-sm">8.3 Claims will be reviewed and verified by EYEOPSY.</p>
        <p className="text-xs sm:text-sm">8.4 Depending on the findings, EYEOPSY may approve a replacement, credit adjustment or refund where appropriate.</p>
        <p className="text-xs sm:text-sm">8.5 Customer-caused damage, improper handling and storage-related damage may not qualify for compensation.</p>
      </section>

      {/* 9. PRODUCT QUALITY & STORAGE */}
      <section id="quality-storage" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">9. Product Quality &amp; Storage</h2>
        <p className="text-xs sm:text-sm">9.1 LENZGLOW products are supplied according to their approved product specifications.</p>
        <p className="text-xs sm:text-sm">9.2 Merchants must store products according to the instructions and conditions mentioned on the product packaging.</p>
        <p className="text-xs sm:text-sm">9.3 Merchants must not alter, tamper with or remove product labels, batch details or manufacturing information.</p>
        <p className="text-xs sm:text-sm">9.4 Products must not be sold beyond their expiry date.</p>
        <p className="text-xs sm:text-sm">9.5 Merchants are responsible for appropriate storage, handling and display after delivery.</p>
      </section>

      {/* 10. PRICING, RESALE & BUSINESS RESPONSIBILITIES */}
      <section id="pricing-resale" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">10. Pricing, Resale &amp; Business Responsibilities</h2>
        <p className="text-xs sm:text-sm">10.1 Merchants are responsible for determining their own resale pricing, subject to applicable laws.</p>
        <p className="text-xs sm:text-sm">10.2 Merchants must not make misleading claims about LENZGLOW products.</p>
        <p className="text-xs sm:text-sm">10.3 Product specifications, ingredients, usage instructions and claims must not be misrepresented.</p>
        <p className="text-xs sm:text-sm">10.4 Merchants must not modify approved product packaging or labels without written authorization.</p>
        <p className="text-xs sm:text-sm">10.5 EYEOPSY reserves the right to update wholesale pricing, product availability and promotional offers.</p>
      </section>

      {/* 11. OFFERS & BENEFITS */}
      <section id="offers" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">11. Offers &amp; Merchant Benefits</h2>
        <p className="text-xs sm:text-sm">11.1 Merchant discounts, promotional schemes and bulk purchase benefits are subject to their respective conditions.</p>
        <p className="text-xs sm:text-sm">11.2 Offers cannot be combined unless expressly permitted.</p>
        <p className="text-xs sm:text-sm">11.3 Promotional benefits are non-transferable unless otherwise specified.</p>
        <p className="text-xs sm:text-sm">11.4 EYEOPSY may revise or withdraw merchant schemes, subject to applicable law and the terms of any confirmed offer.</p>
      </section>

      {/* 12. ACCOUNT SUSPENSION */}
      <section id="suspension" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">12. Account Suspension &amp; Termination</h2>
        <p className="text-xs sm:text-sm">EYEOPSY reserves the right to suspend or terminate merchant access in cases involving:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Fraudulent transactions.</li>
          <li>False business information.</li>
          <li>Unauthorized use of merchant accounts.</li>
          <li>Payment manipulation.</li>
          <li>Misuse of product branding.</li>
          <li>Repeated violations of these terms.</li>
          <li>Activities that harm EYEOPSY’s business interests or reputation.</li>
        </ul>
        <p className="text-xs sm:text-sm">
          Any pending financial obligations shall remain payable despite account suspension or termination.
        </p>
      </section>

      {/* 13. LIMITATION OF LIABILITY */}
      <section id="liability" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">13. Limitation of Liability &amp; Force Majeure</h2>
        <p className="text-xs sm:text-sm">13.1 EYEOPSY shall not be responsible for indirect losses arising from circumstances beyond its reasonable control.</p>
        <p className="text-xs sm:text-sm">13.2 EYEOPSY shall not be held responsible for delays caused by natural disasters, government restrictions, strikes, logistics interruptions, pandemics or other unforeseen circumstances.</p>
        <p className="text-xs sm:text-sm">13.3 Nothing in these terms excludes liability that cannot legally be excluded under applicable law.</p>
      </section>

      {/* 14. GOVERNING LAW */}
      <section id="governing-law" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">14. Governing Law &amp; Dispute Resolution</h2>
        <p className="text-xs sm:text-sm">
          These Merchant Terms &amp; Conditions shall be governed by the laws of India. Disputes shall be addressed through appropriate legal remedies and competent courts having jurisdiction over the matter.
        </p>
      </section>

      {/* 15. GENERAL TERMS */}
      <section id="general" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">15. General Terms</h2>
        <p className="text-xs sm:text-sm">15.1 EYEOPSY reserves the right to update these Merchant Terms &amp; Conditions when necessary.</p>
        <p className="text-xs sm:text-sm">15.2 Any amendments shall be communicated through appropriate business channels or the official website.</p>
        <p className="text-xs sm:text-sm">15.3 These terms apply to all LENZGLOW wholesale and merchant orders placed with EYEOPSY.</p>
        <p className="text-xs sm:text-sm">15.4 Placement of an order and confirmation of payment constitute acceptance of the applicable Merchant Terms &amp; Conditions.</p>
      </section>

      {/* 16. CONTACT & SUPPORT */}
      <section id="contact" className="space-y-3 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">16. Contact &amp; Business Support</h2>
        <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] text-xs sm:text-sm space-y-1">
          <div><strong>Legal Business Name:</strong> EYEOPSY</div>
          <div><strong>Product Brand:</strong> LENZGLOW</div>
          <div><strong>Website:</strong> https://eyeopsy.com</div>
          <div><strong>Email:</strong> eyeopsysupport@gmail.com</div>
          <div><strong>Contact Number:</strong> +91 9909934786</div>
          <div><strong>Business Hours:</strong> Monday – Saturday, 8:30 AM – 8:30 PM (IST)</div>
          <div>
            <strong>Registered Address:</strong> 113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.
          </div>
        </div>
      </section>

      {/* Footer Signoff */}
      <div className="pt-8 border-t border-[#E4E8EF] text-center text-xs text-[#6B7A90] not-prose">
        <p className="font-bold text-[#002050]">© 2026 EYEOPSY. All rights reserved.</p>
        <p className="text-[#F26A21] font-extrabold uppercase tracking-widest mt-1">
          LENZGLOW – CARE FOR YOUR VISION.
        </p>
      </div>
    </LegalLayout>
  );
}

