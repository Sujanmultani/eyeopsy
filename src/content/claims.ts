export interface WhyEyeopsyClaim {
  id: string;
  title: string;
  description: string;
  iconName: "ShieldCheck" | "Building2" | "Sparkles" | "FileCheck2";
  verified: boolean;
}

/**
 * Claims listed here must be verified by the client with empirical proof/lab certification.
 * Any claim with verified: false will NOT render in production.
 */
export const WHY_EYEOPSY_CLAIMS: WhyEyeopsyClaim[] = [
  {
    id: "specialized-formulation",
    title: "Specialized Optical Formulation",
    description: "Engineered specifically to support anti-reflective and coated prescription eyewear lenses.",
    iconName: "ShieldCheck",
    verified: false,
  },
  {
    id: "merchant-direct",
    title: "B2B Merchant Direct Supply",
    description: "Direct wholesale fulfillment to registered eye clinics, optical shops, and optometrists.",
    iconName: "Building2",
    verified: false,
  },
  {
    id: "quality-standards",
    title: "Batch-Controlled Purity",
    description: "Manufactured under controlled processes with consistent optical-grade clarity standards.",
    iconName: "Sparkles",
    verified: false,
  },
  {
    id: "automated-invoicing",
    title: "Compliant Tax Invoicing",
    description: "Automated GST-compliant invoices with itemized HSN codes and shipment tracking.",
    iconName: "FileCheck2",
    verified: false,
  },
];
