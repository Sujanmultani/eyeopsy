import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { connectToDatabase } from "@/server/lib/db";
import { Product } from "@/server/models/Product";
import "@/server/models/Category";
import {
  ProductsInteractiveView,
  SerializedProduct,
} from "./ProductsInteractiveView";

export const metadata = {
  title: "Products & Optical Formulations — EYEOPSY B2B & Retail",
  description:
    "Explore the LENZGLOW™ series and ophthalmic lab supplies: certified 100% safe for multi-layer AR nanocoatings, blue-cut filters, and optical dispensary use across India.",
  openGraph: {
    title: "Products & Optical Formulations — EYEOPSY B2B & Retail",
    description:
      "Explore the LENZGLOW™ series and ophthalmic lab supplies: certified 100% safe for multi-layer AR nanocoatings, blue-cut filters, and optical dispensary use across India.",
    url: "https://eyeopsy.com/products",
    siteName: "EYEOPSY",
    locale: "en_IN",
    type: "website",
  },
};

export default async function ProductsPage() {
  let dbProducts: SerializedProduct[] = [];

  try {
    await connectToDatabase();
    const raw = await Product.find({ status: "active" })
      .populate("categoryId", "name slug")
      .sort({ createdAt: 1 })
      .lean();

    if (raw && raw.length > 0) {
      dbProducts = raw.map((p) => {
        const catName =
          p.categoryId &&
          typeof p.categoryId === "object" &&
          "name" in p.categoryId
            ? (p.categoryId as { name: string }).name
            : p.brand || "Optical Care & Cleaners";

        // Extract primary image and override generic sample/placeholder photos with authentic optical imagery
        let primaryImg =
          p.images?.find((img) => img.isPrimary)?.url ||
          p.images?.[0]?.url ||
          "/images/lenzglow-hero-pedestal.jpg";

        const lowerName = (p.name || "").toLowerCase();
        const lowerCat = catName.toLowerCase();
        
        // If image is a generic stock/pill sample or missing, map to genuine optical assets
        if (
          !primaryImg ||
          primaryImg.includes("photo-1584308666744") ||
          primaryImg.includes("photo-1591076482161") ||
          primaryImg.includes("photo-1581092160607") ||
          primaryImg.includes("sample_")
        ) {
          if (lowerName.includes("plus")) {
            primaryImg = "/images/lenzglow-hero-bg.jpg";
          } else if (lowerName.includes("lenzglow") || lowerCat.includes("cleaner") || lowerCat.includes("care")) {
            primaryImg = "/images/lenzglow-hero-pedestal.jpg";
          } else if (lowerName.includes("tool") || lowerName.includes("screwdriver")) {
            primaryImg = "/images/lenzglow-single.jpg";
          } else if (lowerName.includes("lens") || lowerCat.includes("lens")) {
            primaryImg = "/images/lenzglow-hero-bg-composite.jpg";
          } else {
            primaryImg = "/images/lenzglow-hero-pedestal.jpg";
          }
        }

        const specs =
          p.features && p.features.length > 0
            ? p.features.slice(0, 5)
            : [
                "100% AR Coating Safe",
                "Deionized Molecular Base",
                "Zero Residue Micro-Mist",
                "Batch Tracked & Factory Sealed",
              ];

        const variants = (p.variants || []).map((v, vIdx) => {
          const mrp = (v.mrpPaise || v.retailPricePaise || 12000) / 100;
          const retailPrice = (v.retailPricePaise || 12000) / 100;
          const firstTier = v.tiers && v.tiers.length > 0 ? v.tiers[0] : null;
          const wholesaleEst = firstTier?.pricePaise
            ? firstTier.pricePaise / 100
            : Math.round(mrp * 0.6);

          return {
            sku: v.variantSku || `${p.sku || "SKU"}-${vIdx + 1}`,
            label: v.label || "Standard Unit",
            pack: v.pack || "Bottle",
            weightGrams: v.weightGrams,
            mrp,
            retailPrice,
            wholesaleEstPrice: wholesaleEst,
            sprayCount:
              v.label.includes("50")
                ? "300+ Sprays"
                : v.label.includes("250")
                ? "1,600+ Sprays"
                : "650+ Sprays",
            popular: vIdx === 1 || v.label.includes("100"),
            hasTiers: Boolean(v.tiers && v.tiers.length > 0),
          };
        });

        return {
          id: p._id.toString(),
          name: p.name,
          brand: p.brand || "LENZGLOW",
          category: catName,
          tagline: p.tagline || "Authentic Ophthalmic Formulation",
          description:
            p.description ||
            "Precision optical formulation engineered for optometrists, optical retailers, and optical laboratories.",
          specs,
          image: primaryImg,
          badge: catName.includes("Cleaner")
            ? "Flagship Ophthalmic Solution"
            : catName.includes("Lens")
            ? "Prescription Stock Pair"
            : "Optical Lab Grade",
          rating: 4.9,
          reviewsCount: 180,
          hsn: p.hsn || "3402 90 99",
          gstRate: "18% GST (ITC Eligible)",
          leadTime: "Dispatched in 24h",
          coatingSafe: [
            "Multi-Layer AR (Crizal, Hoya, Zeiss)",
            "UV420 Blue-Cut Nanocoatings",
            "Photochromic Transition Lenses",
            "Polarized Sunglasses",
            "High-Index Polycarbonate",
            "Acetate & Titanium Frames",
          ],
          formulationHighlights: [
            "Pharmaceutical Deionized Water Carrier (>99%)",
            "Gentle Non-Ionic Micellar Surfactant",
            "Polar Anti-Static Surface Shield",
            "pH 7.0 Neutral (Safe on Spring Hinge Screws)",
          ],
          wholesaleTiers: [
            { minQty: 50, unitPrice: Math.round(variants[0]?.mrp * 0.6 || 72), marginPercent: 40 },
            { minQty: 100, unitPrice: Math.round(variants[0]?.mrp * 0.53 || 65), marginPercent: 47 },
            { minQty: 250, unitPrice: Math.round(variants[0]?.mrp * 0.46 || 58), marginPercent: 54 },
          ],
          variants:
            variants.length > 0
              ? variants
              : [
                  {
                    sku: p.sku || "LZG-STD-001",
                    label: "100 ml Practice Spray",
                    pack: "Bottle",
                    mrp: 149,
                    retailPrice: 149,
                    wholesaleEstPrice: 88,
                    sprayCount: "650+ Sprays",
                    popular: true,
                    hasTiers: true,
                  },
                ],
        };
      });
    }
  } catch (err) {
    console.error("Failed to load products from database:", err);
  }

  // Fallback high-fidelity ophthalmic catalogue if database is offline or empty
  const products: SerializedProduct[] =
    dbProducts.length > 0
      ? dbProducts
      : [
          {
            id: "lenzglow-standard",
            name: "LENZGLOW™ Spectacle Lens Cleaner",
            brand: "LENZGLOW",
            category: "Optical Care & Cleaners",
            tagline: "Crystal Clear Vision — Every Time",
            description:
              "Gentle bio-compatible micellar formula designed to lift facial sebum, airborne dust, and fingerprint oils without degrading fragile multi-layer AR or blue-cut nanocoatings.",
            specs: [
              "Precision micro-mist atomizer dispersion (zero puddle pooling)",
              "Certified 100% safe for all AR, blue-cut, and transition nanocoatings",
              "Quick-evaporation zero-residue optical finish (3-5s flash dry)",
              "Pharmaceutical deionized carrier matrix (zero abrasive mineral salts)",
            ],
            image: "/images/lenzglow-hero-pedestal.jpg",
            badge: "Flagship Ophthalmic Solution",
            rating: 4.9,
            reviewsCount: 246,
            hsn: "3402 90 99",
            gstRate: "18% GST (ITC Eligible)",
            leadTime: "Dispatched in 24h",
            coatingSafe: [
              "Multi-Layer AR (Crizal, Hoya, Zeiss, Nikon)",
              "UV420 Blue-Light Filters",
              "Photochromic Transitions",
              "Polarized Sunglasses",
              "Polycarbonate & 1.67 / 1.74 High Index",
              "Acetate, Titanium & Rimless Mounts",
            ],
            formulationHighlights: [
              "Pharmaceutical Grade Deionized Water (>99.2%)",
              "Gentle Non-Ionic Micellar Surfactant Matrix",
              "Anti-Static Polarity Neutralizer",
              "pH 7.0 ± 0.2 Neutral Buffer (Prevents Hinge Rust)",
            ],
            wholesaleTiers: [
              { minQty: 50, unitPrice: 88, marginPercent: 41 },
              { minQty: 100, unitPrice: 79, marginPercent: 47 },
              { minQty: 250, unitPrice: 69, marginPercent: 54 },
            ],
            variants: [
              {
                sku: "LZG-STD-50ML",
                label: "50 ML Pocket Atomizer",
                pack: "Pocket Spray",
                weightGrams: 75,
                mrp: 99,
                retailPrice: 99,
                wholesaleEstPrice: 58,
                sprayCount: "300+ Sprays",
                popular: false,
                hasTiers: true,
              },
              {
                sku: "LZG-STD-100ML",
                label: "100 ML Daily Practice Spray",
                pack: "Practice Bottle",
                weightGrams: 140,
                mrp: 149,
                retailPrice: 149,
                wholesaleEstPrice: 88,
                sprayCount: "650+ Sprays",
                popular: true,
                hasTiers: true,
              },
              {
                sku: "LZG-STD-250ML",
                label: "250 ML Dispensary Refill",
                pack: "Lab Refill Bottle",
                weightGrams: 310,
                mrp: 299,
                retailPrice: 299,
                wholesaleEstPrice: 175,
                sprayCount: "1,600+ Sprays",
                popular: false,
                hasTiers: true,
              },
            ],
          },
          {
            id: "lenzglow-plus",
            name: "LENZGLOW™ PLUS Multi-Surface Lab Formula",
            brand: "LENZGLOW",
            category: "Optical Care & Cleaners",
            tagline: "Heavy-Duty Anti-Static Precision Cleaner",
            description:
              "Reinforced with advanced polar oleophobic agents and static-charge neutralizers for high-definition mobile touchscreens, camera lenses, sapphire watch dials, and dispensary trial lens sets.",
            specs: [
              "Heavy-duty anti-static surface barrier repels airborne dust",
              "Instantly dissolves stubborn sebum, sweat, and cosmetic oils",
              "Non-corrosive to luxury Italian acetate and titanium temples",
              "Approved for clinical dispensary counter & trial lens sterilization",
            ],
            image: "/images/lenzglow-hero-bg.jpg",
            badge: "High-Grade Anti-Static Formula",
            rating: 4.8,
            reviewsCount: 142,
            hsn: "3402 90 99",
            gstRate: "18% GST (ITC Eligible)",
            leadTime: "Dispatched in 24h",
            coatingSafe: [
              "Multi-Layer AR & Super Hydrophobic Lenses",
              "Digital Displays & Retina Screens",
              "Ophthalmic Trial Lens Sets & Loupes",
              "Sapphire & Mineral Watch Crystals",
            ],
            formulationHighlights: [
              "Ultra-Purified Polar Solvent Carrier",
              "Surface Friction Neutralizing Polymers",
              "Zero Alcohol, Zero Ammonia, Zero Silicones",
              "Biodegradable Laboratory Surfactants",
            ],
            wholesaleTiers: [
              { minQty: 50, unitPrice: 105, marginPercent: 42 },
              { minQty: 100, unitPrice: 95, marginPercent: 47 },
              { minQty: 250, unitPrice: 82, marginPercent: 54 },
            ],
            variants: [
              {
                sku: "LZG-PLS-100ML",
                label: "100 ML Daily Practice Spray",
                pack: "Spray Bottle",
                weightGrams: 145,
                mrp: 180,
                retailPrice: 180,
                wholesaleEstPrice: 105,
                sprayCount: "650+ Sprays",
                popular: true,
                hasTiers: true,
              },
              {
                sku: "LZG-PLS-250ML",
                label: "250 ML Clinic Counter Refill",
                pack: "Counter Refill",
                weightGrams: 320,
                mrp: 350,
                retailPrice: 350,
                wholesaleEstPrice: 210,
                sprayCount: "1,600+ Sprays",
                popular: false,
                hasTiers: true,
              },
            ],
          },
          {
            id: "blue-shield-156",
            name: "Blue-Shield 1.56 UV420 Finished Lens Pair",
            brand: "EYEOPSY LAB",
            category: "Single Vision Stock Lenses",
            tagline: "Precision Finished Laboratory Optics",
            description:
              "Laboratory-cast 1.56 refractive index optical monomer with integrated UV420 blue-light monomer absorption and double-sided green hard multi-coat (HMC) anti-reflective nanocoating.",
            specs: [
              "Hard multi-coated (HMC) EMI & anti-reflective nanocoating",
              "Hydrophobic and oleophobic super-slick easy-clean top coat",
              "Power range: -6.00 to +4.00 Sph / up to -2.00 Cyl",
              "Dispensed with factory optical certificate & sealed envelope",
            ],
            image: "/images/lenzglow-hero-pedestal.jpg",
            badge: "Prescription Stock Pair",
            rating: 4.9,
            reviewsCount: 98,
            hsn: "9001 50 00",
            gstRate: "18% GST (ITC Eligible)",
            leadTime: "Dispatched in 24h",
            coatingSafe: [
              "Integrated UV420 Monomer Matrix",
              "Green Reflex Multi-Layer AR",
              "Anti-Static Anti-Scratch Hardcoat",
              "Super Hydrophobic Top Layer",
            ],
            formulationHighlights: [
              "1.56 Optical Polymer Monomer",
              "Abbe Value: 38 (Crisp Edge Dispersion)",
              "Specific Gravity: 1.28 g/cm³",
              "Direct Edging & Rimless Drill Compatible",
            ],
            wholesaleTiers: [
              { minQty: 20, unitPrice: 275, marginPercent: 45 },
              { minQty: 50, unitPrice: 240, marginPercent: 52 },
              { minQty: 100, unitPrice: 210, marginPercent: 58 },
            ],
            variants: [
              {
                sku: "LAB-BS-156-PAIR",
                label: "Standard Finished Pair (0.00 to -4.00)",
                pack: "Sealed Pair",
                weightGrams: 50,
                mrp: 500,
                retailPrice: 450,
                wholesaleEstPrice: 275,
                popular: true,
                hasTiers: true,
              },
              {
                sku: "LAB-BS-156-EXT",
                label: "Extended Power Pair (-4.25 to -6.00)",
                pack: "Sealed Pair",
                weightGrams: 55,
                mrp: 650,
                retailPrice: 580,
                wholesaleEstPrice: 360,
                popular: false,
                hasTiers: true,
              },
            ],
          },
          {
            id: "dispensary-screwdriver-kit",
            name: "Dispensary Precision Screwdriver Kit",
            brand: "EYEOPSY DISPENSARY",
            category: "Dispensary Tools & Accessories",
            tagline: "German-Grade Optical Workshop Tools",
            description:
              "6-piece hardened chrome-vanadium precision optical screwdriver kit for dispensing adjustments, rimless frame mountings, and hinge screw service.",
            specs: [
              "6 Interchangeable magnetized Phillips & Flathead micro-bits",
              "Ergonomic knurled aluminum handle with smooth ball-bearing swivel cap",
              "Compact protective aluminum carrying case",
              "Essential precision tool for every optometric dispensing counter",
            ],
            image: "/images/lenzglow-single.jpg",
            badge: "Workshop Essential",
            rating: 4.9,
            reviewsCount: 78,
            hsn: "8205 59 00",
            gstRate: "18% GST (ITC Eligible)",
            leadTime: "Dispatched in 24h",
            coatingSafe: [
              "Safe on Rimless Drill Mountings",
              "Non-Marring Micro Beveled Tips",
              "Magnetized S2 Hardened Tool Steel",
              "Anodized Aerospace Aluminum Alloy",
            ],
            formulationHighlights: [
              "CNC Milled Knurled Handle",
              "360° Frictionless Palm Swivel",
              "Bit Storage Inside Body",
              "Fits 1.0mm to 1.8mm Temple Screws",
            ],
            wholesaleTiers: [
              { minQty: 10, unitPrice: 540, marginPercent: 40 },
              { minQty: 25, unitPrice: 470, marginPercent: 48 },
              { minQty: 50, unitPrice: 410, marginPercent: 54 },
            ],
            variants: [
              {
                sku: "DSP-TOOL-001",
                label: "6-Piece Workshop Kit",
                pack: "Aluminum Case",
                weightGrams: 110,
                mrp: 900,
                retailPrice: 750,
                wholesaleEstPrice: 540,
                popular: true,
                hasTiers: true,
              },
            ],
          },
        ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD] text-[#44546C] selection:bg-[#F26A21]/20 selection:text-[#002050]">
      <Navbar />
      <main className="flex-1">
        <ProductsInteractiveView products={products} />
      </main>
      <Footer />
    </div>
  );
}
