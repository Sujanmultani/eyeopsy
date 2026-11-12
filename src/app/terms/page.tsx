import { LegalLayout, TocItem } from "@/components/layout/LegalLayout";

export const metadata = {
  title: "Website Policies, Terms & Conditions — EYEOPSY",
  description:
    "Official website policies, terms and conditions, optical dispensing guidelines, and grievance redressal for EYEOPSY.",
  openGraph: {
    title: "Website Policies, Terms & Conditions — EYEOPSY",
    description:
      "Official website policies, terms and conditions, optical dispensing guidelines, and grievance redressal for EYEOPSY.",
    url: "https://eyeopsy.com/terms",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default function TermsPage() {
  const toc: TocItem[] = [
    { id: "definitions", title: "Definitions & Consent" },
    { id: "corporate", title: "Corporate & Legal Policies" },
    { id: "ecommerce", title: "E-Commerce & Ordering Policies" },
    { id: "customer-service", title: "Customer Service Policies" },
    { id: "prescription", title: "Prescription & Clinical Policies" },
    { id: "dispensing", title: "Optical Dispensing Policies" },
    { id: "adaptation", title: "Lens Adaptation Policies" },
    { id: "manufacturing", title: "Manufacturing & Quality" },
    { id: "warranty", title: "Warranty & After-Sales Service" },
    { id: "maintenance", title: "Product Care & Maintenance" },
    { id: "transparency", title: "Product Information & Transparency" },
    { id: "promotions", title: "Promotions & Offers" },
    { id: "liability", title: "Liability & Dispute Resolution" },
    { id: "general", title: "General Terms" },
    { id: "contact-grievance", title: "Contact & Grievance Redressal" },
  ];

  return (
    <LegalLayout
      title="Website Policies, Terms & Conditions"
      lastUpdated="10 November 2026"
      toc={toc}
    >
      {/* Brand & Document Metadata Banner */}
      <div className="p-4 rounded-xl bg-slate-50 border border-[#E4E8EF] text-xs font-mono space-y-1 text-[#44546C] not-prose mb-8">
        <div><strong>Legal Business Name:</strong> EYEOPSY</div>
        <div><strong>Brand:</strong> EYEOPSY | <strong>Tagline:</strong> CARE FOR YOUR VISION</div>
        <div><strong>Business Type:</strong> E-Commerce – Eyewear, Optical &amp; Eye Care Products</div>
        <div><strong>Official Website:</strong> https://eyeopsy.com | <strong>Country:</strong> India</div>
        <div><strong>Effective Date:</strong> 10 November 2026 | <strong>Version:</strong> 1.0</div>
      </div>

      {/* 1. DEFINITIONS */}
      <section id="definitions" className="space-y-4 pt-2">
        <h2 className="text-xl font-bold text-[#002050]">
          1. Definitions, General Interpretation &amp; Customer Consent
        </h2>

        <h3 className="text-base font-bold text-[#002050]">1.1 Definitions</h3>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
          <li><strong>Company / We / Us / Our:</strong> EYEOPSY, the registered legal business operating the website and associated services.</li>
          <li><strong>Brand:</strong> EYEOPSY and its associated product brands.</li>
          <li><strong>Website:</strong> https://eyeopsy.com and its associated digital platforms.</li>
          <li><strong>Customer / User / You:</strong> Any individual accessing, browsing or purchasing through our platforms.</li>
          <li><strong>Products:</strong> Spectacles, prescription eyewear, sunglasses, sports eyewear, kids’ eyewear, optical lenses, contact lenses, lens-care products, LENZGLOW and other eye-care accessories.</li>
          <li><strong>Services:</strong> Online shopping, optical dispensing, product assistance, contact lens-related services and other services offered by EYEOPSY.</li>
          <li><strong>Prescription (Rx):</strong> A valid prescription issued by a qualified eye-care professional.</li>
          <li><strong>Order:</strong> A purchase request submitted through our official website or authorized sales channels.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">1.2 General Interpretation</h3>
        <p className="text-xs sm:text-sm">
          These Terms &amp; Conditions govern the use of EYEOPSY’s website, products and services. Headings are provided for convenience and shall not affect interpretation.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">1.3 Customer Consent &amp; Acceptance</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>By accessing the website, creating an account or placing an order, you agree to these Terms &amp; Conditions.</li>
          <li>You confirm that all information supplied by you is accurate and complete.</li>
          <li>You agree to comply with applicable laws and policies.</li>
          <li>EYEOPSY reserves the right to update these Terms &amp; Conditions when necessary.</li>
          <li>Continued use of the website after policy updates constitutes acceptance of the revised terms, subject to applicable law.</li>
        </ul>
      </section>

      {/* 2. CORPORATE & LEGAL POLICIES */}
      <section id="corporate" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">2. Corporate &amp; Legal Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">2.1 Company Information &amp; Legal Identity</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY is the registered legal business name and the entity responsible for operating its official website, e-commerce activities and associated business operations. EYEOPSY operates in the eyewear, optical products, contact lens and eye-care segments.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.2 Brand Clarification</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>EYEOPSY is the legal business name and principal brand.</li>
          <li>All official invoices, billing records, legal notices and business communications shall identify EYEOPSY.</li>
          <li>Third-party brands and manufacturers featured on our platform remain the property of their respective owners.</li>
          <li>Product listings do not imply ownership of or affiliation with third-party trademarks unless expressly stated.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.3 Website Governance &amp; Use</h3>
        <p className="text-xs sm:text-sm">Customers agree not to:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Use the website for unlawful activities.</li>
          <li>Attempt unauthorized access to website systems.</li>
          <li>Copy, reproduce or misuse website content.</li>
          <li>Upload malicious software or harmful material.</li>
          <li>Manipulate pricing, offers, orders or account systems.</li>
          <li>Misrepresent their identity or business information.</li>
        </ul>
        <p className="text-xs sm:text-sm">EYEOPSY reserves the right to restrict access in cases of violations.</p>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.4 Eligibility</h3>
        <p className="text-xs sm:text-sm">
          Customers must be legally eligible to enter into a purchase agreement. Orders placed for minors must be made by a parent or legal guardian, who accepts responsibility for the transaction and relevant information.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.5 User Accounts</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Customers must provide accurate registration information.</li>
          <li>Login credentials must remain confidential.</li>
          <li>Customers are responsible for activities conducted through their accounts.</li>
          <li>EYEOPSY may suspend accounts involved in fraudulent, abusive or unauthorized activities.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.6 Intellectual Property</h3>
        <p className="text-xs sm:text-sm">
          All EYEOPSY-owned website content, including logos, graphics, photographs, illustrations, product descriptions, designs and written material, is protected by applicable intellectual property laws. Unauthorized copying, reproduction, distribution or commercial use is prohibited.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">2.7 Electronic Communication &amp; Third-Party Services</h3>
        <p className="text-xs sm:text-sm">
          Customers consent to receive order confirmations, invoices, shipping updates, service notifications and other communications electronically. Third-party services, including payment gateways and logistics providers, may be used to facilitate transactions. Their respective terms and policies may also apply.
        </p>
      </section>

      {/* 3. E-COMMERCE & ORDERING POLICIES */}
      <section id="ecommerce" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">3. E-Commerce &amp; Ordering Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">3.1 Terms of Sale &amp; Ordering Process</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Product listings constitute an invitation to purchase.</li>
          <li>Placing an order constitutes an offer by the customer to purchase.</li>
          <li>An order is subject to acceptance, stock availability and payment verification.</li>
          <li>Order confirmation does not necessarily mean dispatch.</li>
          <li>EYEOPSY reserves the right to reject or cancel orders in cases of pricing errors, stock shortages, suspected fraud or other legitimate reasons.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.2 Pricing, Taxes &amp; Billing</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>All prices shall be displayed in Indian Rupees (INR), unless specified otherwise.</li>
          <li>Applicable GST and other charges shall be displayed as required by law.</li>
          <li>Shipping, handling and other applicable charges may be additional.</li>
          <li>Prices and offers may change without prior notice, subject to applicable law.</li>
          <li>Customers must provide accurate billing information.</li>
          <li>GST invoices shall be issued in accordance with applicable tax requirements.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.3 Customer Information Accuracy</h3>
        <p className="text-xs sm:text-sm">Customers are responsible for providing correct:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Name and contact details.</li>
          <li>Billing and delivery addresses.</li>
          <li>Prescription information.</li>
          <li>Pupillary distance (PD).</li>
          <li>Frame and lens specifications.</li>
          <li>Contact lens parameters.</li>
          <li>Other information necessary for order processing.</li>
        </ul>
        <p className="text-xs sm:text-sm">
          EYEOPSY shall not be responsible for errors directly resulting from incorrect information supplied by the customer.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.4 Order Modification &amp; Cancellation</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Modification or cancellation requests should be submitted within 24 hours of placing an order.</li>
          <li>Prescription and customized eyewear orders may not be cancellable once manufacturing begins.</li>
          <li>Requests received after processing or dispatch may not be accepted.</li>
          <li>EYEOPSY reserves the right to cancel suspicious, fraudulent or unverifiable transactions.</li>
          <li>Approved cancellations shall be refunded according to the applicable refund policy.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.5 Shipping &amp; Delivery</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Delivery timelines are estimates and may vary by location.</li>
          <li>Deliveries are handled through logistics partners.</li>
          <li>Delays may occur due to weather, operational disruptions, remote delivery locations or other unforeseen circumstances.</li>
          <li>Customers must provide a complete and accessible delivery address.</li>
          <li>Customers should inspect packages upon receipt and report visible damage or missing items promptly.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.6 Refund &amp; Replacement Policy</h3>
        <p className="text-xs sm:text-sm">Refunds and replacements may be considered in the following circumstances:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Incorrect product received.</li>
          <li>Manufacturing defect.</li>
          <li>Product damaged during transit.</li>
          <li>Missing items or accessories.</li>
          <li>Other genuine issues approved by EYEOPSY.</li>
        </ul>
        <div className="space-y-2 pt-2 text-xs sm:text-sm">
          <p><strong>Prescription and customized products:</strong> Customized prescription lenses and made-to-order eyewear are generally not eligible for returns due to a change of mind. Genuine manufacturing defects and dispensing errors will be assessed separately.</p>
          <p><strong>Non-prescription products:</strong> Eligible non-prescription products may be returned within 14 days of delivery, provided they are unused, undamaged and in their original packaging, subject to the applicable product-specific return policy.</p>
          <p><strong>Hygiene-sensitive products:</strong> Opened contact lenses, opened lens-care solutions and other hygiene-sensitive products may not qualify for return unless defective, incorrect or otherwise eligible under applicable law.</p>
          <p>Approved refunds will ordinarily be processed within 7–10 business days after inspection and approval, subject to payment provider processing times.</p>
        </div>

        <h3 className="text-base font-bold text-[#002050] pt-2">3.7 Return Requirements</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>The original product and packaging must be retained.</li>
          <li>All accessories and complimentary items must be included.</li>
          <li>Original tags, labels and protective markings must remain intact where applicable.</li>
          <li>Customers should provide photographs or an unboxing video when requested to establish transit damage or missing items.</li>
          <li>Products showing customer-caused damage or signs of use may be rejected where permitted by law.</li>
        </ul>
      </section>

      {/* 4. CUSTOMER SERVICE POLICIES */}
      <section id="customer-service" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">4. Customer Service Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">4.1 Customer Support</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY aims to provide professional and responsive customer support through its designated communication channels. Support may include:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Order assistance.</li>
          <li>Product information.</li>
          <li>Eyewear guidance.</li>
          <li>Contact lens product assistance.</li>
          <li>Shipping and delivery queries.</li>
          <li>Return, refund and warranty assistance.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">4.2 Service Standards &amp; Response Time</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY aims to acknowledge customer queries within 24 hours on standard business days. Complex matters involving manufacturers, logistics providers or optical verification may require additional time.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">4.3 Complaint Handling &amp; Grievance Redressal</h3>
        <p className="text-xs sm:text-sm">
          Customers may submit complaints through official support channels. Complaints will be reviewed and addressed according to their nature and applicable consumer protection requirements. Unresolved matters may be escalated to the designated Grievance Officer.
        </p>
      </section>

      {/* 5. PRESCRIPTION & CLINICAL POLICIES */}
      <section id="prescription" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">5. Prescription &amp; Clinical Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">5.1 Prescription Responsibility</h3>
        <p className="text-xs sm:text-sm">
          Customers purchasing prescription eyewear or contact lenses must provide accurate and valid prescription information. The customer is responsible for ensuring that the prescription and relevant measurements are current and appropriate.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.2 Prescription Verification</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY reserves the right to request clarification or verification of prescription details where information is incomplete, inconsistent or appears unsuitable for processing. Orders may be placed on hold until the required information is verified.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.3 Prescription Validity</h3>
        <p className="text-xs sm:text-sm">
          Prescriptions must be valid and suitable for the intended product. As a general guideline, adult prescriptions may be considered valid for up to two years and prescriptions for minors for up to one year, unless the prescribing professional specifies an earlier review. Contact lens prescriptions must include appropriate contact lens specifications and fitting information.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.4 Pupillary Distance (PD)</h3>
        <p className="text-xs sm:text-sm">
          Accurate PD measurement is important for the proper positioning of spectacle lenses. Customers must provide accurate PD measurements when required. EYEOPSY may request clarification or additional measurements before processing an order.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">5.5 Medical Disclaimer</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY provides optical products, eyewear-related services and eye-care solutions. Information on the website is for general informational purposes and does not replace a comprehensive eye examination, medical diagnosis or treatment by a qualified professional. Customers experiencing eye pain, sudden vision changes, redness or other concerning symptoms should seek appropriate professional medical care.
        </p>
      </section>

      {/* 6. OPTICAL DISPENSING POLICIES */}
      <section id="dispensing" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">6. Optical Dispensing Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">6.1 Standards &amp; Accuracy</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY aims to maintain appropriate optical dispensing standards in the selection, processing and fitting of prescription eyewear. The dispensing process may include:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Prescription interpretation.</li>
          <li>Frame selection.</li>
          <li>Lens selection.</li>
          <li>Lens centration.</li>
          <li>PD and fitting measurements.</li>
          <li>Lens manufacturing and edging.</li>
          <li>Final fitting and verification.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">6.2 Verification &amp; Quality Checks</h3>
        <p className="text-xs sm:text-sm">
          Prescription eyewear may undergo verification before dispatch, including checks of Sphere (SPH), Cylinder (CYL), Axis, Addition (ADD), Prism where applicable, Optical centre and centration, and other relevant lens parameters. Manufacturing and dispensing tolerances shall follow applicable optical standards and product specifications.
        </p>
      </section>

      {/* 7. LENS ADAPTATION POLICIES */}
      <section id="adaptation" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">7. Lens Adaptation Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">7.1 Adaptation Period</h3>
        <p className="text-xs sm:text-sm">
          Customers transitioning to new prescriptions or lens designs may experience an adjustment period. This is particularly relevant to progressive, multifocal, office and other specialized lenses. An adaptation period of approximately 14–21 days may be required, depending on the lens design and individual circumstances.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">7.2 Non-Adaptation &amp; Remake Eligibility</h3>
        <p className="text-xs sm:text-sm">
          If visual discomfort persists after the adaptation period, customers should contact EYEOPSY for an assessment. Where a verified manufacturing or dispensing error is identified, an appropriate correction or remake may be offered. Where the issue results from incorrect prescription details or customer-provided measurements, additional charges may apply. All requests will be assessed individually.
        </p>
      </section>

      {/* 8. MANUFACTURING & QUALITY */}
      <section id="manufacturing" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">8. Manufacturing &amp; Quality Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">8.1 Manufacturing Standards</h3>
        <p className="text-xs sm:text-sm">
          Products supplied by EYEOPSY may be sourced from manufacturers, distributors and suppliers. Manufacturing processes and specifications depend on the relevant product and manufacturer.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">8.2 Cosmetic Standards &amp; Tolerances</h3>
        <p className="text-xs sm:text-sm">
          Products undergo quality checks appropriate to their category. Minor cosmetic variations that do not affect the functionality, safety or intended performance of a product may not necessarily constitute manufacturing defects. Product-specific manufacturer tolerances shall apply.
        </p>
      </section>

      {/* 9. WARRANTY & AFTER-SALES SERVICE */}
      <section id="warranty" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">9. Warranty &amp; After-Sales Service Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">9.1 Manufacturer-Specific Warranty Coverage</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY follows the applicable warranty policies provided by the respective product manufacturers.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Warranty duration varies according to the manufacturer and product category.</li>
          <li>Warranty coverage is subject to the manufacturer’s stated conditions.</li>
          <li>Customers must retain their purchase invoice and applicable warranty documentation.</li>
          <li>Warranty claims may require inspection or verification by the manufacturer or its authorized service provider.</li>
          <li>EYEOPSY may assist customers in coordinating eligible warranty claims.</li>
        </ul>
        <p className="text-xs sm:text-sm font-semibold text-[#002050]">
          Important: EYEOPSY does not independently guarantee a fixed warranty period across all products. The applicable manufacturer’s warranty shall govern each product.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">9.2 Warranty Exclusions</h3>
        <p className="text-xs sm:text-sm">
          Warranty coverage shall be subject to the respective manufacturer’s exclusions. These may include accidental damage, scratches and physical impact, breakage due to mishandling, normal wear and tear, damage caused by improper cleaning, exposure to extreme heat or harsh chemicals, unauthorized repairs or modifications, loss or theft, and damage resulting from negligence or misuse.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">9.3 Warranty Claims &amp; After-Sales Service</h3>
        <p className="text-xs sm:text-sm">
          Customers may contact EYEOPSY for assistance with eligible warranty claims. Repair services, replacement components and spare parts depend on manufacturer policies, availability and applicable charges.
        </p>
      </section>

      {/* 10. PRODUCT CARE & MAINTENANCE */}
      <section id="maintenance" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">10. Product Care &amp; Maintenance Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">10.1 Product Handling Responsibility</h3>
        <p className="text-xs sm:text-sm">
          Customers are responsible for appropriate handling and maintenance of products after delivery. Damage caused by accidents, misuse or improper storage may not qualify for warranty coverage.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">10.2 Eyewear Care Instructions</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Use a clean microfiber cloth.</li>
          <li>Use a suitable optical lens-cleaning solution (such as LENZGLOW).</li>
          <li>Avoid tissues, paper towels and abrasive materials.</li>
          <li>Avoid exposing eyewear to extreme heat.</li>
          <li>Store spectacles in a protective case.</li>
          <li>Handle frames using both hands.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">10.3 Contact Lens Care</h3>
        <p className="text-xs sm:text-sm">
          Contact lens users must follow instructions provided by the manufacturer and their eye-care professional. Customers should follow recommended cleaning, disinfection, storage and replacement schedules. Contact lenses must not be shared with others.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">10.4 LENZGLOW &amp; Lens Care Products</h3>
        <p className="text-xs sm:text-sm">
          LENZGLOW and other lens-care products must be used according to their product-specific instructions. Customers should follow the directions printed on the packaging, use products only for their stated purpose, check product labels and warnings before use, avoid contact with eyes unless expressly permitted by product instructions, keep products away from children, and store products under recommended conditions.
        </p>
      </section>

      {/* 11. PRODUCT INFORMATION & TRANSPARENCY */}
      <section id="transparency" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">11. Product Information &amp; Transparency Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">11.1 Product Descriptions &amp; Specifications</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY makes reasonable efforts to provide accurate product descriptions, photographs, specifications, prices and availability information. Actual product colours and appearance may vary slightly due to screen settings, lighting and manufacturing variations. Product dimensions and measurements are approximate unless otherwise specified.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">11.2 Availability &amp; Limitations</h3>
        <p className="text-xs sm:text-sm">
          All products are subject to availability. If an ordered product becomes unavailable or fails the final quality inspection, EYEOPSY may offer an alternative of comparable value or an appropriate refund.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">11.3 Brand &amp; Manufacturer Information</h3>
        <p className="text-xs sm:text-sm">
          Third-party brands and products are subject to their respective manufacturer’s specifications, warranty terms and usage instructions. EYEOPSY does not modify manufacturer warranties unless expressly stated.
        </p>
      </section>

      {/* 12. PROMOTIONS & OFFERS */}
      <section id="promotions" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">12. Promotions, Offers &amp; Loyalty Policies</h2>

        <h3 className="text-base font-bold text-[#002050]">12.1 Offers, Coupons &amp; Discounts</h3>
        <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
          <li>Only one promotional offer or coupon may be applied per order unless otherwise specified.</li>
          <li>Offers cannot be combined unless expressly permitted.</li>
          <li>Coupon codes cannot be exchanged for cash.</li>
          <li>Promotional benefits cannot ordinarily be applied retrospectively to completed orders.</li>
          <li>Offers are subject to validity periods, eligibility and product restrictions.</li>
          <li>EYEOPSY reserves the right to modify or withdraw promotional campaigns, subject to applicable law.</li>
        </ul>

        <h3 className="text-base font-bold text-[#002050] pt-2">12.2 Abuse Prevention</h3>
        <p className="text-xs sm:text-sm">
          Attempts to misuse promotional offers, create fraudulent accounts, manipulate referrals or exploit pricing systems may result in account suspension and order cancellation.
        </p>
      </section>

      {/* 13. LEGAL LIABILITY */}
      <section id="liability" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">13. Legal Liability, Compliance &amp; Dispute Resolution</h2>

        <h3 className="text-base font-bold text-[#002050]">13.1 Limitation of Liability</h3>
        <p className="text-xs sm:text-sm">
          To the extent permitted under applicable law, EYEOPSY shall not be responsible for indirect or consequential losses arising from circumstances beyond its reasonable control. Nothing in these Terms &amp; Conditions shall exclude or restrict rights or remedies that cannot lawfully be excluded or restricted under applicable Indian law.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">13.2 Customer Responsibility</h3>
        <p className="text-xs sm:text-sm">
          Customers agree not to misuse EYEOPSY platforms, infringe intellectual property rights or engage in unlawful activities. Any liability arising from a customer’s unlawful conduct shall be addressed in accordance with applicable law.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">13.3 Force Majeure</h3>
        <p className="text-xs sm:text-sm">
          EYEOPSY shall not be held responsible for delays or failures caused by events beyond reasonable control, including natural disasters, pandemics, government restrictions, strikes or disruptions, war or civil unrest, logistics interruptions, and telecommunications or infrastructure failures.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">13.4 Governing Law &amp; Jurisdiction</h3>
        <p className="text-xs sm:text-sm">
          These Terms &amp; Conditions shall be governed by the laws of India. Disputes shall be addressed through appropriate legal remedies and competent courts having jurisdiction over the matter, subject to applicable consumer protection laws.
        </p>

        <h3 className="text-base font-bold text-[#002050] pt-2">13.5 Entire Agreement &amp; Severability</h3>
        <p className="text-xs sm:text-sm">
          These Terms &amp; Conditions, together with applicable product policies and other referenced website policies, constitute the agreement governing the customer’s use of EYEOPSY services. If any provision is held unenforceable, the remaining provisions shall continue to apply to the extent permitted by law.
        </p>
      </section>

      {/* 14. GENERAL TERMS */}
      <section id="general" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">14. General Terms</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
          <li>EYEOPSY reserves the right to amend website policies and operational procedures.</li>
          <li>Product-specific policies may apply in addition to these general terms.</li>
          <li>Customers are responsible for reviewing applicable product information before purchasing.</li>
          <li>EYEOPSY may suspend or restrict services where necessary for security, legal compliance or operational reasons.</li>
          <li>Nothing in these terms limits statutory consumer rights.</li>
          <li>These terms apply to all customers accessing or purchasing through EYEOPSY platforms.</li>
          <li>
            Merchant registration, wholesale pricing, bulk purchases, credit arrangements and merchant-specific obligations are governed by a separate <strong>Merchant Terms &amp; Conditions</strong> document.
          </li>
        </ul>
      </section>

      {/* 15. CONTACT & GRIEVANCE REDRESSAL */}
      <section id="contact-grievance" className="space-y-4 pt-6 border-t border-[#E4E8EF]">
        <h2 className="text-xl font-bold text-[#002050]">15. Contact Information &amp; Grievance Redressal</h2>

        <h3 className="text-base font-bold text-[#002050]">15.1 Customer Support</h3>
        <p className="text-xs sm:text-sm">
          For product enquiries, order assistance, returns, refunds, warranty claims and other support:
        </p>
        <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] text-xs sm:text-sm space-y-1">
          <div><strong>Legal Business Name:</strong> EYEOPSY</div>
          <div><strong>Website:</strong> https://eyeopsy.com</div>
          <div><strong>Email:</strong> eyeopsysupport@gmail.com</div>
          <div><strong>Contact Number:</strong> +91 9909934786</div>
          <div><strong>Business Hours:</strong> Monday to Saturday, 8:30 AM – 8:30 PM (IST)</div>
        </div>

        <h3 className="text-base font-bold text-[#002050] pt-3">15.2 Grievance Redressal Officer</h3>
        <p className="text-xs sm:text-sm">
          In accordance with applicable Indian consumer protection and e-commerce requirements, EYEOPSY has designated a Grievance Redressal Officer to address customer complaints and unresolved concerns:
        </p>
        <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF] text-xs sm:text-sm space-y-1">
          <div><strong>Name:</strong> Grievance Officer Eyeopsy</div>
          <div><strong>Designation:</strong> Grievance Redressal Officer</div>
          <div><strong>Legal Entity:</strong> EYEOPSY</div>
          <div><strong>Email:</strong> eyeopsysupport@gmail.com</div>
          <div><strong>Registered Address:</strong> 113P/114, Shiv Society, Mandvi, Surat, Gujarat – 394160, India.</div>
        </div>
        <p className="text-xs text-[#6B7A90] italic">
          Customer grievances shall be acknowledged and addressed within the timelines prescribed under applicable law.
        </p>
      </section>

      {/* Footer Signoff */}
      <div className="pt-8 border-t border-[#E4E8EF] text-center text-xs text-[#6B7A90] not-prose">
        <p className="font-bold text-[#002050]">© 2026 EYEOPSY. All rights reserved.</p>
        <p className="text-[#F26A21] font-extrabold uppercase tracking-widest mt-1">
          EYEOPSY — CARE FOR YOUR VISION.
        </p>
      </div>
    </LegalLayout>
  );
}
