import fs from "fs";
import path from "path";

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

import { connectToDatabase } from "../lib/db";
import { Product } from "../models/Product";
import { StockSummary } from "../models/StockSummary";
import { Category } from "../models/Category";
import { Brand } from "../models/Brand";

async function migrateProducts() {
  console.log("🔄 Starting Product Schema Migration...");
  await connectToDatabase();

  const products = await Product.find({});
  console.log(`Found ${products.length} products to evaluate.`);

  let migratedCount = 0;

  for (const product of products) {
    let changed = false;

    // 1. Backfill status
    if (!product.status || !["draft", "in_review", "approved", "active", "paused", "discontinued"].includes(product.status)) {
      product.status = "draft";
      changed = true;
    }

    // 2. Backfill version
    if (!product.version || product.version < 1) {
      product.version = 1;
      changed = true;
    }

    // 3. Ensure Category & HSN
    if (!product.hsn) {
      if (product.categoryId) {
        const cat = await Category.findById(product.categoryId);
        product.hsn = cat?.hsnDefault || "9001";
      } else {
        product.hsn = "9001";
      }
      changed = true;
    }

    // 4. Ensure Brand exists in Brand master
    if (product.brand) {
      const brandDoc = await Brand.findOne({ name: product.brand });
      if (!brandDoc) {
        await Brand.create({
          name: product.brand,
          slug: product.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          prefix: product.brand.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "BRD",
          status: "active",
        });
      }
    }

    // 5. Backfill Images
    if (product.images && product.images.length > 0) {
      product.images.forEach((img, idx) => {
        if (!img.alt) {
          img.alt = `${product.name} image ${idx + 1}`;
          changed = true;
        }
        if (img.sortOrder === undefined) {
          img.sortOrder = idx + 1;
          changed = true;
        }
      });
    }

    // 6. Ensure Variants are NEVER dropped and contain all required fields
    if (product.variants && product.variants.length > 0) {
      for (let i = 0; i < product.variants.length; i++) {
        const v = product.variants[i];
        if (!v.variantSku) {
          v.variantSku = `${product.sku}-V${i + 1}`;
          changed = true;
        }
        if (!v.label) {
          v.label = `Variant ${i + 1}`;
          changed = true;
        }
        if (v.stockTracked === undefined) {
          v.stockTracked = true;
          changed = true;
        }
        if (!v.status) {
          v.status = "active";
          changed = true;
        }
        if (!v.tiers) {
          v.tiers = [];
        }

        // Ensure StockSummary exists
        await StockSummary.findOneAndUpdate(
          { variantSku: v.variantSku },
          {
            $setOnInsert: {
              productId: product._id,
              variantSku: v.variantSku,
              available: 0,
              reserved: 0,
              damaged: 0,
              reorderLevel: 10,
            },
          },
          { upsert: true }
        );
      }
    }

    if (changed) {
      await product.save();
      migratedCount++;
    }
  }

  console.log(`✅ Migration complete. Successfully inspected ${products.length} products, updated ${migratedCount}.`);
  process.exit(0);
}

migrateProducts().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
