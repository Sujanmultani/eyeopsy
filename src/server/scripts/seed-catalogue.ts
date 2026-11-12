import fs from "fs";
import path from "path";

// Simple env file loader for CLI scripts
function loadEnv(filePath: string) {
  if (fs.existsSync(filePath)) {
    const lines = fs.readFileSync(filePath, "utf-8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv(path.resolve(process.cwd(), ".env.local"));
loadEnv(path.resolve(process.cwd(), ".env"));

import mongoose from "mongoose";
import { connectToDatabase } from "../lib/db";
import { Category } from "../models/Category";
import { Product, IProduct } from "../models/Product";
import { Brand } from "../models/Brand";
import { StockSummary } from "../models/StockSummary";
import { StockLedger } from "../models/StockLedger";
import { Settings } from "../models/Settings";
import { Offer } from "../models/Offer";

async function seedCatalogue() {
  console.log("🌱 Connecting to MongoDB Atlas for catalogue seeding...");
  await connectToDatabase();

  // 1. Ensure Global Settings exist
  console.log("⚙️  Checking Global Settings...");
  let settings = await Settings.findOne({ key: "global" });
  if (!settings) {
    settings = await Settings.create({
      key: "global",
      firstOrderMinQty: 50,
      repeatOrderMinQty: 100,
      minQtyScope: "cart_total",
      trialEnabled: true,
      trialQty: 10,
      reservationMinutes: 30,
      defaultGstPercent: 18,
      offerBands: [
        { minPaise: 0, maxPaise: 2000000, offerIds: [] },
        { minPaise: 2000000, maxPaise: 5000000, offerIds: [] },
        { minPaise: 5000000, maxPaise: null, offerIds: [] },
      ],
    });
    console.log("✅ Global settings initialized.");
  }

  // 2. Clear Existing Sample Data
  console.log("🧹 Clearing old sample products and categories...");
  await Category.deleteMany({});
  await Brand.deleteMany({});
  await Product.deleteMany({});
  await StockSummary.deleteMany({});
  await StockLedger.collection.deleteMany({});
  await Offer.deleteMany({});

  // 3. Seed Brand Master
  console.log("🏢 Seeding Brands...");
  await Brand.create([
    { name: "LENZGLOW", slug: "lenzglow", prefix: "LZG", status: "active", description: "Optical cleaning solutions" },
    { name: "EYEOPSY LAB", slug: "eyeopsy-lab", prefix: "LAB", status: "active", description: "Precision finished & digital lenses" },
    { name: "EYEOPSY DISPENSARY", slug: "eyeopsy-dispensary", prefix: "DSP", status: "active", description: "Workshop tools & accessories" },
  ]);

  // 4. Seed 4 Categories with attribute definitions & HSN defaults
  console.log("📁 Seeding 4 Categories with Attribute Definitions...");
  const catCare = await Category.create({
    name: "Optical Care & Cleaners",
    slug: "optical-care",
    hsnDefault: "3402",
    sortOrder: 1,
    status: "active",
    attributeDefinitions: [
      { key: "volume_ml", label: "Volume (ml)", type: "number", required: true },
      { key: "formula", label: "Formula Type", type: "select", options: ["Standard Anti-Static", "Hydrophobic Polymer", "Alcohol Free"] },
    ],
  });

  const catSV = await Category.create({
    name: "Single Vision Stock Lenses",
    slug: "single-vision-lenses",
    hsnDefault: "9001",
    sortOrder: 2,
    status: "active",
    attributeDefinitions: [
      { key: "refractive_index", label: "Refractive Index", type: "select", options: ["1.56", "1.59", "1.61", "1.67", "1.74"] },
      { key: "coating", label: "Coating Type", type: "select", options: ["Hard Multi-Coat (HMC)", "Blue-Shield UV420", "Super-Hydrophobic"] },
      { key: "material", label: "Lens Material", type: "select", options: ["CR-39", "MR-8", "MR-7", "Polycarbonate"] },
    ],
  });

  const catProg = await Category.create({
    name: "Progressive & Specialty Lenses",
    slug: "progressive-lenses",
    hsnDefault: "9001",
    sortOrder: 3,
    status: "active",
    attributeDefinitions: [
      { key: "corridor_length", label: "Corridor Length (mm)", type: "select", options: ["12mm", "14mm", "17mm"] },
      { key: "design_type", label: "Design Surface", type: "select", options: ["Digital Freeform HD", "Conventional Front-Surface"] },
    ],
  });

  const catTools = await Category.create({
    name: "Dispensary Tools & Accessories",
    slug: "optical-accessories",
    hsnDefault: "8205",
    sortOrder: 4,
    status: "active",
    attributeDefinitions: [
      { key: "material", label: "Material", type: "text" },
      { key: "pack_count", label: "Pieces per Pack", type: "number" },
    ],
  });

  // 5. Seed Sample Offers
  console.log("🏷️  Seeding Sample Offers...");
  const offerTier1 = await Offer.create({
    title: "Bulk Wholesale Tier 1 (₹20,000+)",
    type: "percent",
    value: 5,
    minOrderPaise: 2000000,
    validFrom: new Date(),
    validTo: new Date(Date.now() + 180 * 24 * 3600 * 1000),
    status: "active",
  });

  const offerTier2 = await Offer.create({
    title: "Super Wholesale Tier 2 (₹50,000+)",
    type: "percent",
    value: 10,
    minOrderPaise: 5000000,
    validFrom: new Date(),
    validTo: new Date(Date.now() + 180 * 24 * 3600 * 1000),
    status: "active",
  });

  settings.offerBands = [
    { minPaise: 0, maxPaise: 2000000, offerIds: [] },
    { minPaise: 2000000, maxPaise: 5000000, offerIds: [offerTier1._id as mongoose.Types.ObjectId] },
    { minPaise: 5000000, maxPaise: null, offerIds: [offerTier2._id as mongoose.Types.ObjectId] },
  ];
  await settings.save();

  // 6. Seed Sample Products
  console.log("📦 Seeding Sample Products with realistic metadata and sample flags...");

  const sampleProductsData: Array<Record<string, unknown>> = [
    {
      sku: "LZG-CARE-0001",
      name: "LENZGLOW Optical Lens Cleaner",
      slug: "lenzglow-optical-lens-cleaner",
      brand: "LENZGLOW",
      categoryId: catCare._id,
      tagline: "Crystal Clear Vision - Every Time",
      description: "High-performance optical lens cleaning spray for prescription spectacles, sunglasses, and high-index AR coated lenses.",
      features: [
        "Anti-static dust-repellent shield",
        "Safe for all multi-coated EMI/AR lenses",
        "Streak-free quick evaporation formula",
        "Fine-mist atomizing pump sprayer",
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_lenzglow_50",
          alt: "LENZGLOW 50ml optical lens spray bottle [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "LZG-CARE-0001-V1",
          label: "50 ml Pocket Spray",
          pack: "Bottle",
          weightGrams: 75,
          retailPricePaise: 12000,
          merchantPricePaise: 7500,
          mrpPaise: 12000,
          stockTracked: true,
          status: "active",
          tiers: [
            { minQty: 50, pricePaise: 7000 },
            { minQty: 100, pricePaise: 6500 },
          ],
        },
        {
          variantSku: "LZG-CARE-0001-V2",
          label: "100 ml Retail Bottle",
          pack: "Bottle",
          weightGrams: 140,
          retailPricePaise: 15000,
          merchantPricePaise: 9000,
          mrpPaise: 15000,
          stockTracked: true,
          status: "active",
          tiers: [
            { minQty: 50, pricePaise: 8500 },
            { minQty: 100, pricePaise: 8000 },
          ],
        },
      ],
      attributes: { volume_ml: 100, formula: "Standard Anti-Static" },
      hsn: "3402",
      gstRatePercent: 18,
      trialEligible: true,
      minQtyOverride: 20,
      status: "active",
      visibility: "public",
      version: 1,
    },
    {
      sku: "LZG-CARE-0002",
      name: "LENZGLOW PLUS Hydrophobic Cleaner",
      slug: "lenzglow-plus-hydrophobic-cleaner",
      brand: "LENZGLOW",
      categoryId: catCare._id,
      tagline: "Make Every Lens Glow",
      description: "Advanced hydrophobic nano-coating spray with silane polymers that create a slick, water-repellent layer.",
      features: [
        "Dual-Action Hydrophobic & Oleophobic Shield",
        "Fingerprint & facial oil resistant barrier",
        "Prevents AC condensation and fogging",
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_lenzglow_plus",
          alt: "LENZGLOW PLUS hydrophobic cleaner amber bottle [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "LZG-CARE-0002-V1",
          label: "100 ml Premium Amber Spray",
          pack: "Amber Bottle",
          weightGrams: 145,
          retailPricePaise: 18000,
          merchantPricePaise: 10000,
          mrpPaise: 18000,
          stockTracked: true,
          status: "active",
        },
      ],
      attributes: { volume_ml: 100, formula: "Hydrophobic Polymer" },
      hsn: "3402",
      gstRatePercent: 18,
      trialEligible: true,
      status: "active",
      visibility: "public",
      version: 1,
    },
    {
      sku: "LAB-LENS-0001",
      name: "Blue-Shield 1.56 UV420 Finished Lens Pair",
      slug: "blue-shield-156-uv420-pair",
      brand: "EYEOPSY LAB",
      categoryId: catSV._id,
      tagline: "Total Digital Screen Protection",
      description: "Finished stock lens pair with monomer blue block and green EMI anti-reflective coating.",
      features: ["Blocks 420nm high-energy visible light", "UV400 total protection", "Hydrophobic easy-clean topcoat"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_lens_bs_156",
          alt: "Blue-Shield 1.56 UV420 ophthalmic lens pair [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "LAB-LENS-0001-V1",
          label: "Finished Stock Pair (-6.00 to +4.00)",
          pack: "Pair",
          weightGrams: 40,
          retailPricePaise: 45000,
          merchantPricePaise: 25000,
          mrpPaise: 50000,
          stockTracked: true,
          status: "active",
        },
      ],
      attributes: { refractive_index: "1.56", coating: "Blue-Shield UV420", material: "CR-39" },
      hsn: "9001",
      gstRatePercent: 12,
      trialEligible: false,
      status: "active",
      visibility: "public",
      version: 1,
    },
    {
      sku: "LAB-LENS-0002",
      name: "Hi-Index 1.61 Super-Hydrophobic Lens Pair",
      slug: "hi-index-161-super-hydrophobic-pair",
      brand: "EYEOPSY LAB",
      categoryId: catSV._id,
      tagline: "Slim Profile for Moderate Prescriptions",
      description: "20% thinner and lighter than CR-39 standard lenses. Features super-hydrophobic lotus-effect coating.",
      features: ["Abbe value 42", "High tensile strength for rimless frames", "Ultra-smooth repellent coating"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_lens_hi_161",
          alt: "Hi-Index 1.61 finished stock pair [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "LAB-LENS-0002-V1",
          label: "1.61 HC/HMC Stock Pair",
          pack: "Pair",
          weightGrams: 35,
          retailPricePaise: 95000,
          merchantPricePaise: 55000,
          mrpPaise: 110000,
          stockTracked: true,
          status: "active",
        },
      ],
      attributes: { refractive_index: "1.61", coating: "Super-Hydrophobic", material: "MR-8" },
      hsn: "9001",
      gstRatePercent: 12,
      trialEligible: false,
      status: "active",
      visibility: "public",
      version: 1,
    },
    {
      sku: "LAB-PROG-0001",
      name: "ClearSight Easy-Adapt 1.56 Progressive Lens Pair",
      slug: "clearsight-easy-adapt-progressive-156",
      brand: "EYEOPSY LAB",
      categoryId: catProg._id,
      tagline: "Effortless Natural Vision Transition",
      description: "Wide reading zone and soft peripheral astigmatic blending for first-time presbyopes.",
      features: ["14mm corridor progression", "Soft transition design minimizes swim effect", "Multi-layer green AR"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_prog_ea_156",
          alt: "ClearSight 1.56 progressive lens pair [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "LAB-PROG-0001-V1",
          label: "1.56 Semi-Finished Pair",
          pack: "Pair",
          weightGrams: 45,
          retailPricePaise: 210000,
          merchantPricePaise: 120000,
          mrpPaise: 250000,
          stockTracked: true,
          status: "active",
        },
      ],
      attributes: { corridor_length: "14mm", design_type: "Conventional Front-Surface" },
      hsn: "9001",
      gstRatePercent: 12,
      trialEligible: false,
      status: "active",
      visibility: "public",
      version: 1,
    },
    {
      sku: "DSP-TOOL-0001",
      name: "Dispensary Precision Screwdriver Kit",
      slug: "optical-dispensary-screwdriver-kit",
      brand: "EYEOPSY DISPENSARY",
      categoryId: catTools._id,
      tagline: "Essential Optical Workshop Precision Tool",
      description: "Hardened steel precision screwdrivers for eyewear frame hinges, nose pad screws, and rimless nuts.",
      features: ["Magnetic tip for micro-screws", "Rotatable end-cap for ergonomic torque", "Hardened chrome-vanadium steel"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80",
          publicId: "sample_screwdriver_kit",
          alt: "Dispensary precision screwdriver set [Sample]",
          isPrimary: true,
          sortOrder: 1,
        },
      ],
      variants: [
        {
          variantSku: "DSP-TOOL-0001-V1",
          label: "6-Piece Workshop Set",
          pack: "Kit",
          weightGrams: 200,
          retailPricePaise: 75000,
          merchantPricePaise: 45000,
          mrpPaise: 90000,
          stockTracked: true,
          status: "active",
        },
      ],
      attributes: { material: "Chrome-Vanadium Steel", pack_count: 6 },
      hsn: "8205",
      gstRatePercent: 18,
      trialEligible: false,
      status: "active",
      visibility: "public",
      version: 1,
    },
  ];

  for (const item of sampleProductsData) {
    const product = (await Product.create(item)) as unknown as IProduct;

    for (const v of product.variants) {
      await StockSummary.create({
        productId: product._id,
        variantSku: v.variantSku,
        available: 500,
        reserved: 0,
        damaged: 0,
        reorderLevel: 20,
      });

      await StockLedger.create({
        productId: product._id,
        variantSku: v.variantSku,
        type: "receipt",
        qty: 500,
        qtyChange: 500,
        balanceAfter: 500,
        refType: "manual",
        refId: "SEED-INIT-500",
        reason: "Opening stock seed sample",
        actorId: "system_seeder",
        actorRole: "system",
      });
    }

    console.log(`  ✓ Product created: ${product.name} (${product.sku}) [HSN: ${product.hsn}]`);
  }

  console.log("🎉 Sample Catalogue Seeding Complete!");
  process.exit(0);
}

seedCatalogue().catch((err) => {
  console.error("❌ Seed catalogue failed:", err);
  process.exit(1);
});
