"use client";

import React, { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { formatPaiseToINR, paiseToRupees } from "@/lib/format";
import {
  Package,
  Plus,
  Search,
  Edit2,
  AlertCircle,
  Loader2,
  X,
  Upload,
  Copy,
  Trash2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  Check,
  Download,
  ImageIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { FormField } from "@/components/ui/FormField";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";

// --- Types & Interfaces ---

export interface VariantTier {
  minQty: number;
  pricePaise: number;
}

export interface ProductVariantForm {
  variantSku: string;
  label: string;
  pack?: string;
  color?: string;
  barcode?: string;
  weightGrams?: number;
  dimensions?: { lengthCm?: number; widthCm?: number; heightCm?: number };
  retailPriceRupees: number | "";
  merchantPriceRupees: number | "";
  mrpRupees: number | "";
  stockTracked: boolean;
  status: "active" | "paused" | "discontinued";
  openingStock?: number | "";
  tiers: VariantTier[];
}

export interface ProductImageForm {
  url: string;
  publicId: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface CategoryAttributeDef {
  key: string;
  label: string;
  type: "text" | "select" | "number" | "boolean";
  options?: string[];
  required?: boolean;
}

export interface CategoryOption {
  _id: string;
  name: string;
  slug: string;
  hsnDefault?: string;
  attributeDefinitions?: CategoryAttributeDef[];
}

export interface BrandOption {
  _id: string;
  name: string;
  slug: string;
  prefix: string;
}

export type ProductTabKey = "basic" | "variants" | "images" | "details" | "inventory" | "tax" | "preview" | "versions";

export interface ProductVersionDoc {
  _id: string;
  versionNumber: number;
  snapshot: Record<string, unknown>;
  changedBy: string;
  changedByEmail?: string;
  reason?: string;
  createdAt: string;
}

export interface ProductListItem {
  _id: string;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: { _id: string; name: string; slug: string } | null;
  subcategoryId?: { _id: string; name: string; slug: string } | null;
  tagline?: string;
  description?: string;
  features: string[];
  images: ProductImageForm[];
  variants: Array<{
    variantSku: string;
    label: string;
    retailPricePaise: number;
    merchantPricePaise: number;
    mrpPaise: number;
    stockTracked: boolean;
    status: string;
    tiers?: VariantTier[];
  }>;
  totalAvailable?: number;
  totalReserved?: number;
  hsn: string;
  gstRatePercent: number;
  trialEligible: boolean;
  status: "draft" | "in_review" | "approved" | "active" | "paused" | "discontinued";
  version: number;
  updatedAt: string;
}

// Initial Empty State (NO dummy defaults)
const createEmptyForm = () => ({
  sku: "",
  name: "",
  slug: "",
  brand: "",
  categoryId: "",
  subcategoryId: "",
  collectionNames: [] as string[],
  tagline: "",
  description: "",
  features: [] as string[],
  images: [] as ProductImageForm[],
  variants: [] as ProductVariantForm[],
  attributes: {} as Record<string, unknown>,
  tags: [] as string[],
  usageInstructions: "",
  seoTitle: "",
  seoDescription: "",
  videoUrl: "",
  model3dUrl: "",
  hsn: "",
  gstRatePercent: 18,
  taxCategory: "Standard Optical",
  minQtyOverride: "" as number | "",
  trialEligible: false,
  quotationRequired: false,
  visibility: "public" as "public" | "merchants_only" | "verified_merchants_only",
  status: "draft" as "draft" | "in_review" | "approved" | "active" | "paused" | "discontinued",
  updateReason: "",
});

const HSN_MASTER: Record<string, string> = {
  "3402": "Organic surface-active agents, lens cleaners & wash solutions",
  "9001": "Optical fibres, ophthalmic lenses, spectacle blanks & contact lenses",
  "9002": "Mounted lenses, optical elements, filters for instruments",
  "9003": "Frames and mountings for spectacles, goggles or the like",
  "9004": "Corrective, protective spectacles & sunglasses",
  "8205": "Hand precision tools, optical screwdrivers & pliers",
  "6307": "Optical microfiber cleaning cloths & wipes",
};

export default function AdminProductsPage() {
  // --- Data State ---
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<{ trialEnabled: boolean; firstOrderMinQty: number; repeatOrderMinQty: number }>({
    trialEnabled: true,
    firstOrderMinQty: 50,
    repeatOrderMinQty: 100,
  });

  // --- Filtering & Pagination ---
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [missingImageFilter, setMissingImageFilter] = useState(false);
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // --- UI Notifications & Feedback ---
  const [toast, setToast] = useState<{ type: "success" | "warning" | "danger" | "info"; message: string } | null>(null);
  const showToast = (message: string, type: "success" | "warning" | "danger" | "info" = "success") => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // --- Side Sheet Form State ---
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductListItem | null>(null);
  const [formData, setFormData] = useState(createEmptyForm());
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"basic" | "variants" | "images" | "details" | "inventory" | "tax" | "preview" | "versions">("basic");
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Unsaved changes confirm dialog
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Autosave status indicator
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);

  // --- Modals State ---
  // Tier pricing modal
  const [tierModalVariantIdx, setTierModalVariantIdx] = useState<number | null>(null);
  // Version history
  const [versions, setVersions] = useState<ProductVersionDoc[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [restoreVersionTarget, setRestoreVersionTarget] = useState<number | null>(null);
  // Delete / Discontinue confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; sku: string; isDraft: boolean } | null>(null);
  // CSV Import modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvFileContent, setCsvFileContent] = useState("");
  const [importDryRunResult, setImportDryRunResult] = useState<{
    totalRows: number;
    validCount: number;
    errorCount: number;
    errors: Array<{ row: number; sku: string; errors: string[] }>;
    appliedCount?: number;
  } | null>(null);
  const [importing, setImporting] = useState(false);
  // Add Brand inline modal
  const [isAddBrandOpen, setIsAddBrandOpen] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandPrefix, setNewBrandPrefix] = useState("");

  // --- Initial Data Load ---
  useEffect(() => {
    loadCatalogue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadCatalogue() {
    try {
      const [prodRes, catRes, brandRes, setRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/brands"),
        fetch("/api/admin/settings").catch(() => null),
      ]);

      if (prodRes.ok) {
        const pData = await prodRes.json();
        setProducts(pData.products || []);
      }
      if (catRes.ok) {
        const cData = await catRes.json();
        setCategories(cData.categories || []);
      }
      if (brandRes.ok) {
        const bData = await brandRes.json();
        setBrands(bData.brands || []);
      }
      if (setRes && setRes.ok) {
        const sData = await setRes.json();
        if (sData.settings) {
          setSettings({
            trialEnabled: sData.settings.trialEnabled !== false,
            firstOrderMinQty: sData.settings.firstOrderMinQty || 50,
            repeatOrderMinQty: sData.settings.repeatOrderMinQty || 100,
          });
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load catalogue data";
      showToast(msg, "danger");
    } finally {
      setLoading(false);
    }
  }

  // --- Autosave Draft Locally ---
  useEffect(() => {
    if (!isSheetOpen || !isDirty) return;
    const timeout = setTimeout(() => {
      const storageKey = `eyeopsy_draft_${editingProduct ? editingProduct._id : "new"}`;
      localStorage.setItem(storageKey, JSON.stringify({ form: formData, time: Date.now() }));
      const dateStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      setLastAutosavedAt(dateStr);
    }, 1200);
    return () => clearTimeout(timeout);
  }, [formData, isDirty, isSheetOpen, editingProduct]);

  // Check and offer draft restore when opening new product
  const checkSavedDraft = (targetId: string | null) => {
    const key = `eyeopsy_draft_${targetId || "new"}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.form) {
          return parsed;
        }
      } catch {
        // ignore
      }
    }
    return null;
  };

  const clearSavedDraft = (targetId: string | null) => {
    const key = `eyeopsy_draft_${targetId || "new"}`;
    localStorage.removeItem(key);
    setLastAutosavedAt(null);
  };

  // --- Open Product Editor ---
  const handleOpenCreate = () => {
    const savedDraft = checkSavedDraft(null);
    setEditingProduct(null);
    setFormErrors({});
    setIsDirty(false);
    setActiveTab("basic");

    if (savedDraft) {
      setFormData(savedDraft.form);
      const timeStr = new Date(savedDraft.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setLastAutosavedAt(timeStr);
      showToast(`Restored unsaved local draft from ${timeStr}`, "info");
    } else {
      setFormData(createEmptyForm());
      setLastAutosavedAt(null);
    }
    setIsSheetOpen(true);
  };

  const handleOpenEdit = async (product: ProductListItem) => {
    setEditingProduct(product);
    setFormErrors({});
    setIsDirty(false);
    setActiveTab("basic");

    // Fetch full product details including variants and stock
    try {
      const res = await fetch(`/api/admin/products/${product._id}`);
      if (!res.ok) throw new Error("Failed to load product details");
      const data = await res.json();
      const p = data.product;

      const loadedVariants: ProductVariantForm[] = (p.variants || []).map((v: {
        variantSku: string;
        label: string;
        pack?: string;
        color?: string;
        barcode?: string;
        weightGrams?: number;
        dimensions?: { lengthCm?: number; widthCm?: number; heightCm?: number };
        retailPricePaise: number;
        merchantPricePaise: number;
        mrpPaise: number;
        stockTracked?: boolean;
        status?: string;
        tiers?: VariantTier[];
      }) => ({
        variantSku: v.variantSku,
        label: v.label,
        pack: v.pack || "",
        color: v.color || "",
        barcode: v.barcode || "",
        weightGrams: v.weightGrams,
        dimensions: v.dimensions || {},
        retailPriceRupees: paiseToRupees(v.retailPricePaise),
        merchantPriceRupees: paiseToRupees(v.merchantPricePaise),
        mrpRupees: paiseToRupees(v.mrpPaise),
        stockTracked: v.stockTracked !== false,
        status: v.status || "active",
        openingStock: "",
        tiers: v.tiers || [],
      }));

      setFormData({
        sku: p.sku || "",
        name: p.name || "",
        slug: p.slug || "",
        brand: p.brand || "",
        categoryId: typeof p.categoryId === "object" ? p.categoryId?._id : p.categoryId || "",
        subcategoryId: typeof p.subcategoryId === "object" ? p.subcategoryId?._id : p.subcategoryId || "",
        collectionNames: p.collectionNames || [],
        tagline: p.tagline || "",
        description: p.description || "",
        features: p.features || [],
        images: (p.images || []).map((img: {
          url: string;
          publicId: string;
          alt?: string;
          isPrimary: boolean;
          sortOrder?: number;
        }) => ({
          url: img.url,
          publicId: img.publicId,
          alt: img.alt || p.name,
          isPrimary: img.isPrimary,
          sortOrder: img.sortOrder || 1,
        })),
        variants: loadedVariants,
        attributes: p.attributes || {},
        tags: p.tags || [],
        usageInstructions: p.usageInstructions || "",
        seoTitle: p.seoTitle || "",
        seoDescription: p.seoDescription || "",
        videoUrl: p.videoUrl || "",
        model3dUrl: p.model3dUrl || "",
        hsn: p.hsn || "",
        gstRatePercent: p.gstRatePercent ?? 18,
        taxCategory: p.taxCategory || "Standard Optical",
        minQtyOverride: p.minQtyOverride ?? "",
        trialEligible: !!p.trialEligible,
        quotationRequired: !!p.quotationRequired,
        visibility: p.visibility || "public",
        status: p.status || "draft",
        updateReason: "",
      });

      // Load Version History
      loadVersionHistory(product._id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load product details";
      showToast(msg, "danger");
    } finally {
      setIsSheetOpen(true);
    }
  };

  const loadVersionHistory = async (productId: string) => {
    try {
      setLoadingVersions(true);
      const res = await fetch(`/api/admin/products/${productId}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data.versions || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleCloseSheet = () => {
    if (isDirty) {
      setShowExitConfirm(true);
    } else {
      setIsSheetOpen(false);
    }
  };

  // --- Field Mutators ---
  const updateField = (field: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Auto-Suggest SKU based on Brand + Category counter
  const handleAutoSuggestSku = async () => {
    try {
      const selectedCat = categories.find((c) => c._id === formData.categoryId);
      const url = `/api/admin/products/suggest-sku?brand=${encodeURIComponent(formData.brand)}&categorySlug=${encodeURIComponent(selectedCat?.slug || "")}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.sku) {
          updateField("sku", data.sku);
        }
      }
    } catch {
      // ignore
    }
  };

  // Live Auto Slug from Name
  const handleNameChange = (val: string) => {
    updateField("name", val);
    if (!editingProduct) {
      const generated = val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      updateField("slug", generated);
    }
  };

  // Blur Check Unique SKU
  const handleSkuBlur = async () => {
    if (!formData.sku.trim()) return;
    try {
      const excludeParam = editingProduct ? `&excludeId=${editingProduct._id}` : "";
      const res = await fetch(`/api/admin/products/check-unique?sku=${encodeURIComponent(formData.sku.trim())}${excludeParam}`);
      if (res.ok) {
        const data = await res.json();
        if (!data.isUnique) {
          setFormErrors((prev) => ({ ...prev, sku: `SKU '${formData.sku}' is already in use.` }));
        }
      }
    } catch {
      // ignore
    }
  };

  // Blur Check Unique Slug
  const handleSlugBlur = async () => {
    if (!formData.slug.trim()) return;
    try {
      const excludeParam = editingProduct ? `&excludeId=${editingProduct._id}` : "";
      const res = await fetch(`/api/admin/products/check-unique?slug=${encodeURIComponent(formData.slug.trim())}${excludeParam}`);
      if (res.ok) {
        const data = await res.json();
        if (!data.isUnique) {
          setFormErrors((prev) => ({ ...prev, slug: `Slug '${formData.slug}' is already in use.` }));
        }
      }
    } catch {
      // ignore
    }
  };

  // Category change: sync HSN default if current is empty
  const handleCategoryChange = (catId: string) => {
    updateField("categoryId", catId);
    const cat = categories.find((c) => c._id === catId);
    if (cat?.hsnDefault && !formData.hsn) {
      updateField("hsn", cat.hsnDefault);
    }
  };

  // --- Variants Management ---
  const addVariantRow = () => {
    const nextIdx = formData.variants.length + 1;
    const baseSku = formData.sku.trim() || "PRD";
    const newVariant: ProductVariantForm = {
      variantSku: `${baseSku}-V${nextIdx}`,
      label: "",
      pack: "",
      color: "",
      barcode: "",
      weightGrams: undefined,
      dimensions: {},
      retailPriceRupees: "",
      merchantPriceRupees: "",
      mrpRupees: "",
      stockTracked: true,
      status: "active",
      openingStock: "",
      tiers: [],
    };
    updateField("variants", [...formData.variants, newVariant]);
  };

  const updateVariant = (index: number, updates: Partial<ProductVariantForm>) => {
    const next = formData.variants.map((v, idx) => (idx === index ? { ...v, ...updates } : v));
    updateField("variants", next);
  };

  const removeVariant = async (index: number) => {
    const target = formData.variants[index];
    if (editingProduct && target.variantSku) {
      // Check if existing variant in product
      const isExisting = editingProduct.variants?.some((v) => v.variantSku === target.variantSku);
      if (isExisting) {
        // Confirm if it can be removed or should be discontinued
        const proceed = window.confirm(
          `Variant '${target.variantSku}' cannot be deleted if it has stock, orders, or quotation records.\n\nClick OK to attempt removal, or Cancel to keep it (or change its status to 'Discontinued').`
        );
        if (!proceed) return;
      }
    }
    const next = formData.variants.filter((_, idx) => idx !== index);
    updateField("variants", next);
  };

  // --- Images Management ---
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 5 * 1024 * 1024) {
        showToast(`File '${file.name}' exceeds the 5 MB limit.`, "danger");
        continue;
      }

      const body = new FormData();
      body.append("file", file);

      try {
        const res = await fetch("/api/admin/products/upload-image", {
          method: "POST",
          body,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Upload failed");
        }

        const isFirst = formData.images.length === 0 && i === 0;
        const newImg: ProductImageForm = {
          url: data.url,
          publicId: data.publicId,
          alt: formData.name ? `${formData.name} image` : file.name.replace(/\.[^/.]+$/, ""),
          isPrimary: isFirst,
          sortOrder: formData.images.length + 1,
        };

        setFormData((prev) => ({
          ...prev,
          images: [...prev.images, newImg],
        }));
        setIsDirty(true);
        showToast(`Uploaded '${file.name}' successfully.`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to upload image";
        showToast(msg, "danger");
      }
    }
    e.target.value = "";
  };

  const moveImage = (index: number, direction: "up" | "down") => {
    const nextImages = [...formData.images];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= nextImages.length) return;

    const temp = nextImages[index];
    nextImages[index] = nextImages[targetIdx];
    nextImages[targetIdx] = temp;

    // re-assign sortOrder
    nextImages.forEach((img, idx) => {
      img.sortOrder = idx + 1;
    });

    updateField("images", nextImages);
  };

  const setPrimaryImage = (index: number) => {
    const nextImages = formData.images.map((img, idx) => ({
      ...img,
      isPrimary: idx === index,
    }));
    updateField("images", nextImages);
  };

  const deleteImage = (index: number) => {
    const nextImages = formData.images.filter((_, idx) => idx !== index);
    if (nextImages.length > 0 && !nextImages.some((img) => img.isPrimary)) {
      nextImages[0].isPrimary = true;
    }
    nextImages.forEach((img, idx) => {
      img.sortOrder = idx + 1;
    });
    updateField("images", nextImages);
  };

  // --- Features Management ---
  const addFeature = () => {
    if (formData.features.length >= 10) {
      showToast("Maximum of 10 key features allowed.", "warning");
      return;
    }
    updateField("features", [...formData.features, ""]);
  };

  const updateFeature = (index: number, text: string) => {
    const next = formData.features.map((f, idx) => (idx === index ? text.slice(0, 120) : f));
    updateField("features", next);
  };

  const removeFeature = (index: number) => {
    updateField("features", formData.features.filter((_, idx) => idx !== index));
  };

  // --- Validation Routine ---
  const validateForm = (isPublishingTarget: boolean) => {
    const errors: Record<string, string> = {};

    if (!formData.sku.trim()) errors.sku = "Product SKU is required.";
    if (!formData.name.trim()) errors.name = "Product name is required.";
    if (!formData.slug.trim()) errors.slug = "URL slug is required.";
    if (!formData.brand.trim()) errors.brand = "Brand is required.";
    if (!formData.categoryId) errors.categoryId = "Category must be selected.";

    if (formData.variants.length === 0) {
      errors.variants = "At least one product variant is required.";
    } else {
      const skus = new Set<string>();
      formData.variants.forEach((v, idx) => {
        if (!v.variantSku.trim()) errors[`variant_${idx}_sku`] = `Variant #${idx + 1} SKU is required.`;
        if (skus.has(v.variantSku.trim())) errors[`variant_${idx}_sku`] = `Duplicate variant SKU '${v.variantSku}'.`;
        skus.add(v.variantSku.trim());

        if (!v.label.trim()) errors[`variant_${idx}_label`] = `Variant #${idx + 1} label is required.`;

        const mPrice = Number(v.merchantPriceRupees);
        const rPrice = Number(v.retailPriceRupees);
        const mrp = Number(v.mrpRupees);

        if (isNaN(mPrice) || mPrice < 0) errors[`variant_${idx}_mprice`] = "Wholesale price must be >= 0.";
        if (isNaN(rPrice) || rPrice < 0) errors[`variant_${idx}_rprice`] = "Retail price must be >= 0.";
        if (isNaN(mrp) || mrp < 0) errors[`variant_${idx}_mrp`] = "MRP must be >= 0.";

        if (mPrice > rPrice) errors[`variant_${idx}_pricing`] = "Wholesale price must be <= Retail price.";
        if (rPrice > mrp) errors[`variant_${idx}_pricing_mrp`] = "Retail price must be <= MRP.";
      });
    }

    if (formData.images.some((img) => !img.alt.trim())) {
      errors.images = "All product images must have descriptive alt text.";
    }

    if (isPublishingTarget) {
      if (formData.images.length === 0) {
        errors.images = "At least one product image is required before publishing.";
      }
      if (!formData.hsn || !/^\d{4}(\d{2})?(\d{2})?$/.test(formData.hsn)) {
        errors.hsn = "Valid 4, 6, or 8 digit HSN code is required before publishing.";
      }
      if (!formData.variants.some((v) => v.stockTracked)) {
        errors.variants = "At least one variant must have stock tracked before publishing.";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // --- Save / Publish Handler ---
  const handleSave = async (targetStatus?: "draft" | "active") => {
    const isPublish = targetStatus === "active" || (!targetStatus && formData.status === "active");
    if (!validateForm(isPublish)) {
      showToast("Please resolve all validation errors before proceeding.", "danger");
      return;
    }

    if (isPublish) {
      setPublishing(true);
    } else {
      setSaving(true);
    }

    try {
      // Build clean variants payload
      const variantsPayload = formData.variants.map((v) => ({
        variantSku: v.variantSku.trim(),
        label: v.label.trim(),
        pack: v.pack?.trim() || undefined,
        color: v.color?.trim() || undefined,
        barcode: v.barcode?.trim() || undefined,
        weightGrams: v.weightGrams ? Number(v.weightGrams) : undefined,
        dimensions: v.dimensions,
        retailPricePaise: Math.round(Number(v.retailPriceRupees) * 100),
        merchantPricePaise: Math.round(Number(v.merchantPriceRupees) * 100),
        mrpPaise: Math.round(Number(v.mrpRupees) * 100),
        stockTracked: v.stockTracked,
        status: v.status,
        openingStock: v.openingStock !== "" && Number(v.openingStock) > 0 ? Number(v.openingStock) : undefined,
        tiers: v.tiers || [],
      }));

      const payload: Record<string, unknown> = {
        sku: formData.sku.trim(),
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        brand: formData.brand.trim(),
        categoryId: formData.categoryId,
        subcategoryId: formData.subcategoryId || undefined,
        collectionNames: formData.collectionNames,
        tagline: formData.tagline?.trim() || undefined,
        description: formData.description?.trim() || undefined,
        features: formData.features.filter((f) => f.trim().length > 0),
        images: formData.images,
        variants: variantsPayload,
        attributes: formData.attributes,
        tags: formData.tags,
        usageInstructions: formData.usageInstructions?.trim() || undefined,
        seoTitle: formData.seoTitle?.trim() || undefined,
        seoDescription: formData.seoDescription?.trim() || undefined,
        videoUrl: formData.videoUrl?.trim() || undefined,
        model3dUrl: formData.model3dUrl?.trim() || undefined,
        hsn: formData.hsn.trim(),
        gstRatePercent: Number(formData.gstRatePercent),
        taxCategory: formData.taxCategory,
        minQtyOverride: formData.minQtyOverride !== "" ? Number(formData.minQtyOverride) : undefined,
        trialEligible: formData.trialEligible,
        quotationRequired: formData.quotationRequired,
        visibility: formData.visibility,
        status: targetStatus || formData.status,
      };

      if (editingProduct) {
        payload.expectedUpdatedAt = editingProduct.updatedAt;
        if (formData.updateReason) {
          payload.reason = formData.updateReason.trim();
        }

        const res = await fetch(`/api/admin/products/${editingProduct._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 409) {
            throw new Error(data.error || "This record was changed by someone else. Please reload.");
          }
          throw new Error(data.error || "Failed to update product");
        }

        clearSavedDraft(editingProduct._id);
        showToast(`Product '${formData.name}' updated successfully.`);
      } else {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to create product");
        }

        clearSavedDraft(null);
        showToast(`Product '${formData.name}' created successfully.`);
      }

      setIsDirty(false);
      setIsSheetOpen(false);
      await loadCatalogue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred while saving.";
      showToast(msg, "danger");
    } finally {
      setSaving(false);
      setPublishing(false);
    }
  };

  // --- Duplicate Product ---
  const handleDuplicate = async (productId: string) => {
    try {
      const res = await fetch(`/api/admin/products/${productId}/duplicate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duplicate failed");

      showToast(`Duplicated into draft '${data.product.sku}'.`);
      await loadCatalogue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to duplicate product";
      showToast(msg, "danger");
    }
  };

  // --- Delete / Discontinue Confirmation ---
  const executeDelete = async () => {
    if (!deleteTarget) return;
    try {
      const isHard = deleteTarget.isDraft;
      const res = await fetch(`/api/admin/products/${deleteTarget.id}?hard=${isHard}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");

      showToast(data.message || (isHard ? "Product deleted." : "Product discontinued."));
      setDeleteTarget(null);
      await loadCatalogue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Operation failed";
      showToast(msg, "danger");
    }
  };

  // --- Bulk Actions ---
  const handleBulkStatusChange = async (targetStatus: "active" | "paused" | "discontinued") => {
    if (selectedIds.size === 0) return;
    let count = 0;
    for (const id of Array.from(selectedIds)) {
      try {
        await fetch(`/api/admin/products/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: targetStatus, reason: `Bulk status update to ${targetStatus}` }),
        });
        count++;
      } catch {
        // continue
      }
    }
    showToast(`Updated ${count} products to '${targetStatus}'.`);
    setSelectedIds(new Set());
    await loadCatalogue();
  };

  // --- Restore Version ---
  const handleRestoreVersion = (verNum: number) => {
    setRestoreVersionTarget(verNum);
  };

  const executeRestoreVersion = async () => {
    if (!editingProduct || !restoreVersionTarget) return;
    const verNum = restoreVersionTarget;
    try {
      const res = await fetch(`/api/admin/products/${editingProduct._id}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionNumber: verNum }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to restore version");

      showToast(`Restored product to Version #${verNum}.`);
      setRestoreVersionTarget(null);
      setIsSheetOpen(false);
      await loadCatalogue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to restore version";
      showToast(msg, "danger");
    }
  };

  // --- Inline Add Brand ---
  const handleCreateBrandInline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;

    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBrandName.trim(),
          prefix: newBrandPrefix.trim().toUpperCase() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create brand");

      setBrands((prev) => [...prev, data.brand]);
      updateField("brand", data.brand.name);
      setIsAddBrandOpen(false);
      setNewBrandName("");
      setNewBrandPrefix("");
      showToast(`Brand '${data.brand.name}' added.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create brand";
      showToast(msg, "danger");
    }
  };

  // --- CSV Import Dry Run & Commit ---
  const handleCsvDryRun = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result as string;
      setCsvFileContent(content);
      setImporting(true);

      try {
        const res = await fetch("/api/admin/products/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csvData: content, dryRun: true }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Dry run failed");
        setImportDryRunResult(data);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to parse CSV";
        showToast(msg, "danger");
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCommitCsvImport = async () => {
    if (!csvFileContent) return;
    setImporting(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvData: csvFileContent, dryRun: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");

      showToast(`Imported ${data.appliedCount} products successfully.`);
      setIsImportModalOpen(false);
      setImportDryRunResult(null);
      setCsvFileContent("");
      await loadCatalogue();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to commit import";
      showToast(msg, "danger");
    } finally {
      setImporting(false);
    }
  };

  // --- Filtered Product List ---
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (categoryFilter !== "all" && p.categoryId?._id !== categoryFilter) return false;
      if (brandFilter !== "all" && p.brand !== brandFilter) return false;
      if (missingImageFilter && (p.images || []).length > 0) return false;
      if (lowStockFilter && (p.totalAvailable ?? 0) > 20) return false;

      if (search.trim()) {
        const term = search.trim().toLowerCase();
        const matchName = p.name?.toLowerCase().includes(term);
        const matchSku = p.sku?.toLowerCase().includes(term);
        const matchBrand = p.brand?.toLowerCase().includes(term);
        const matchTag = p.tagline?.toLowerCase().includes(term);
        const matchVar = p.variants?.some((v) => v.variantSku?.toLowerCase().includes(term));
        if (!matchName && !matchSku && !matchBrand && !matchTag && !matchVar) return false;
      }
      return true;
    });
  }, [products, search, statusFilter, categoryFilter, brandFilter, missingImageFilter, lowStockFilter]);

  // Selected Category attributes definition for Details tab
  const activeCategoryDef = useMemo(() => {
    return categories.find((c) => c._id === formData.categoryId);
  }, [categories, formData.categoryId]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] max-w-md">
          <Toast
            type={toast.type}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* Page Header */}
      <PageHeader
        title="Product Catalogue"
        subtitle="Manage master SKU specifications, multi-tiered wholesale pricing, and variants"
        action={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCsvFileContent("");
                setImportDryRunResult(null);
                setIsImportModalOpen(true);
              }}
            >
              <Upload className="w-4 h-4 mr-2" />
              Import CSV
            </Button>
            <a
              href="/api/admin/products/export"
              download
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold border border-border rounded-xl bg-surface hover:bg-surface-secondary text-text-body transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </a>
            <Button type="button" variant="primary" onClick={handleOpenCreate}>
              <Plus className="w-4 h-4 mr-2" />
              New Product
            </Button>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search by name, SKU, brand, or tagline..."
              value={search}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none bg-surface"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="in_review">In Review</option>
              <option value="approved">Approved</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
            >
              <option value="all">All Brands</option>
              {brands.map((b) => (
                <option key={b._id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLowStockFilter(!lowStockFilter)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors flex-1 ${
                lowStockFilter
                  ? "bg-amber-100 border-amber-300 text-amber-900"
                  : "bg-surface border-border text-text-muted hover:text-text-body"
              }`}
            >
              Low Stock (≤20)
            </button>
            <button
              type="button"
              onClick={() => setMissingImageFilter(!missingImageFilter)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors flex-1 ${
                missingImageFilter
                  ? "bg-rose-100 border-rose-300 text-rose-900"
                  : "bg-surface border-border text-text-muted hover:text-text-body"
              }`}
            >
              No Images
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between p-3 bg-navy text-white rounded-xl text-xs font-medium">
            <span>{selectedIds.size} products selected</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkStatusChange("active")}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white"
              >
                Set Active
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusChange("paused")}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 rounded-lg text-white"
              >
                Pause
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusChange("discontinued")}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 rounded-lg text-white"
              >
                Discontinue
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="px-2 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-white ml-2"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Products Table */}
      <Card>
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-text-muted">
            <Loader2 className="w-8 h-8 animate-spin text-orange mb-2" />
            <span className="text-sm">Loading product catalogue...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-text-muted">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <h4 className="font-bold text-navy text-base">No products found</h4>
            <p className="text-xs text-text-muted mt-1">Try adjusting your filters or create a new product.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-secondary/40 border-b border-border text-xs font-semibold uppercase text-text-muted">
                <tr>
                  <th className="px-3 py-3 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredProducts.length && filteredProducts.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(new Set(filteredProducts.map((p) => p._id)));
                        } else {
                          setSelectedIds(new Set());
                        }
                      }}
                      className="rounded"
                    />
                  </th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Brand & Category</th>
                  <th className="px-3 py-3">Variants & Price</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((p) => {
                  const primaryImg = p.images?.find((img) => img.isPrimary)?.url || p.images?.[0]?.url;
                  const minMerchant = p.variants?.length
                    ? Math.min(...p.variants.map((v) => v.merchantPricePaise))
                    : 0;
                  const maxMerchant = p.variants?.length
                    ? Math.max(...p.variants.map((v) => v.merchantPricePaise))
                    : 0;
                  const isDraft = p.status === "draft";

                  return (
                    <tr key={p._id} className="hover:bg-surface-secondary/20 transition-colors">
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(p._id)}
                          onChange={(e) => {
                            const next = new Set(selectedIds);
                            if (e.target.checked) next.add(p._id);
                            else next.delete(p._id);
                            setSelectedIds(next);
                          }}
                          className="rounded"
                        />
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-surface-secondary border border-border flex items-center justify-center overflow-hidden flex-shrink-0 relative">
                            {primaryImg ? (
                              <Image src={primaryImg} alt={p.name} fill className="object-cover" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-text-muted opacity-40" />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-navy flex items-center gap-1.5">
                              {p.name}
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary text-text-muted border border-border">
                                v{p.version || 1}
                              </span>
                            </div>
                            <div className="text-xs font-mono text-text-muted">{p.sku}</div>
                            {p.tagline && <div className="text-[11px] text-text-muted italic">{p.tagline}</div>}
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs">
                        <div className="font-semibold text-text-body">{p.brand}</div>
                        <div className="text-text-muted">{p.categoryId?.name || "General"}</div>
                        {p.hsn && <div className="text-[11px] font-mono text-text-muted">HSN: {p.hsn}</div>}
                      </td>

                      <td className="px-3 py-3 text-xs">
                        <div className="font-semibold text-navy">
                          {minMerchant === maxMerchant
                            ? formatPaiseToINR(minMerchant)
                            : `${formatPaiseToINR(minMerchant)} - ${formatPaiseToINR(maxMerchant)}`}
                        </div>
                        <div className="text-text-muted text-[11px]">
                          {p.variants?.length || 0} variant{p.variants?.length !== 1 ? "s" : ""}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs">
                        <div className="font-semibold text-text-body">
                          {p.totalAvailable ?? 0} available
                        </div>
                        {(p.totalReserved ?? 0) > 0 && (
                          <div className="text-[11px] text-amber-700">({p.totalReserved} reserved)</div>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <StatusChip status={p.status} />
                      </td>

                      <td className="px-3 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-text-muted hover:text-navy hover:bg-surface-secondary rounded-lg transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(p._id)}
                            className="p-1.5 text-text-muted hover:text-navy hover:bg-surface-secondary rounded-lg transition-colors"
                            title="Duplicate Product"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                id: p._id,
                                name: p.name,
                                sku: p.sku,
                                isDraft,
                              })
                            }
                            className="p-1.5 text-text-muted hover:text-status-danger hover:bg-rose-50 rounded-lg transition-colors"
                            title={isDraft ? "Delete Draft" : "Discontinue Product"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* --- Side Sheet Product Form (240ms Framer Motion Slide-in) --- */}
      <AnimatePresence>
        {isSheetOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCloseSheet}
              className="absolute inset-0 bg-navy/40 backdrop-blur-xs"
            />

            {/* Sheet Panel */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="absolute inset-y-0 right-0 w-full max-w-4xl bg-surface border-l border-border shadow-2xl flex flex-col z-10"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-surface-secondary/20">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-navy tracking-tight">
                      {editingProduct ? `Edit Product: ${editingProduct.sku}` : "Create New Product"}
                    </h2>
                    <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-surface border border-border text-text-muted">
                      Status: {formData.status}
                    </span>
                  </div>
                  <div className="text-xs text-text-muted mt-0.5 flex items-center gap-2">
                    {lastAutosavedAt && (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Draft autosaved at {lastAutosavedAt}
                      </span>
                    )}
                    {isDirty && !lastAutosavedAt && (
                      <span className="text-amber-700">Unsaved changes</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloseSheet}
                  className="p-2 text-text-muted hover:text-navy rounded-xl hover:bg-surface-secondary transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs Navigation */}
              <div className="flex items-center px-6 border-b border-border bg-surface overflow-x-auto text-xs font-semibold">
                {[
                  { key: "basic", label: "Basic" },
                  { key: "variants", label: "Variants & Pricing" },
                  { key: "images", label: "Images & Media" },
                  { key: "details", label: "Details" },
                  { key: "inventory", label: "Inventory" },
                  { key: "tax", label: "Tax & Rules" },
                  { key: "preview", label: "Live Preview" },
                  ...(editingProduct ? [{ key: "versions", label: "Version History" }] : []),
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key as ProductTabKey)}
                    className={`px-4 py-3 border-b-2 whitespace-nowrap transition-colors ${
                      activeTab === tab.key
                        ? "border-orange text-orange font-bold"
                        : "border-transparent text-text-muted hover:text-navy"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content Body (Cross-fade animation) */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                    className="space-y-6"
                  >
                    {/* TAB 1: BASIC */}
                    {activeTab === "basic" && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            label="SKU Code"
                            required
                            error={formErrors.sku}
                            hint="Auto-suggested from brand prefix + category sequence"
                          >
                            <div className="flex gap-2">
                              <input
                                type="text"
                                required
                                placeholder="e.g. LZG-CARE-0001"
                                value={formData.sku}
                                onChange={(e) => updateField("sku", e.target.value.toUpperCase())}
                                onBlur={handleSkuBlur}
                                className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleAutoSuggestSku}
                                title="Auto-generate next sequential SKU"
                              >
                                Auto
                              </Button>
                            </div>
                          </FormField>

                          <FormField label="Product Name" required error={formErrors.name}>
                            <input
                              type="text"
                              required
                              placeholder="e.g. LENZGLOW Optical Lens Cleaner"
                              value={formData.name}
                              onChange={(e) => handleNameChange(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                            />
                          </FormField>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            label="URL Slug"
                            required
                            error={formErrors.slug}
                            hint="Canonical merchant web path"
                          >
                            <input
                              type="text"
                              required
                              placeholder="lenzglow-optical-lens-cleaner"
                              value={formData.slug}
                              onChange={(e) => updateField("slug", e.target.value.toLowerCase())}
                              onBlur={handleSlugBlur}
                              className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                            />
                          </FormField>

                          <FormField label="Brand" required error={formErrors.brand}>
                            <div className="flex gap-2">
                              <select
                                required
                                value={formData.brand}
                                onChange={(e) => updateField("brand", e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                              >
                                <option value="">Select Brand...</option>
                                {brands.map((b) => (
                                  <option key={b._id} value={b.name}>
                                    {b.name} ({b.prefix})
                                  </option>
                                ))}
                              </select>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsAddBrandOpen(true)}
                              >
                                + Brand
                              </Button>
                            </div>
                          </FormField>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField label="Primary Category" required error={formErrors.categoryId}>
                            <select
                              required
                              value={formData.categoryId}
                              onChange={(e) => handleCategoryChange(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                            >
                              <option value="">Select Category...</option>
                              {categories.map((c) => (
                                <option key={c._id} value={c._id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </FormField>

                          <FormField label="Lifecycle Status" hint="Controlled workflow transition">
                            <select
                              value={formData.status}
                              onChange={(e) => updateField("status", e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                            >
                              <option value="draft">Draft</option>
                              <option value="in_review">In Review</option>
                              <option value="approved">Approved</option>
                              <option value="active">Active (Published)</option>
                              <option value="paused">Paused</option>
                              <option value="discontinued">Discontinued</option>
                            </select>
                          </FormField>
                        </div>

                        <FormField label="Product Tagline" hint="Product-specific headline, never a global placeholder">
                          <input
                            type="text"
                            placeholder="e.g. Crystal Clear Vision - Every Time"
                            value={formData.tagline}
                            onChange={(e) => updateField("tagline", e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                          />
                        </FormField>

                        <FormField label="Short Description">
                          <textarea
                            rows={3}
                            placeholder="Brief optical product description for catalogue cards..."
                            value={formData.description}
                            onChange={(e) => updateField("description", e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                          />
                        </FormField>
                      </div>
                    )}

                    {/* TAB 2: VARIANTS & PRICING */}
                    {activeTab === "variants" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-sm font-bold text-navy">Product Variants & Pricing</h3>
                            <p className="text-xs text-text-muted">
                              Repeatable variants with wholesale merchant pricing, retail price, and MRP in Rupees.
                            </p>
                          </div>
                          <Button type="button" variant="outline" size="sm" onClick={addVariantRow}>
                            <Plus className="w-3.5 h-3.5 mr-1" />
                            Add Variant
                          </Button>
                        </div>

                        {formErrors.variants && (
                          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{formErrors.variants}</span>
                          </div>
                        )}

                        <div className="space-y-4">
                          <AnimatePresence initial={false}>
                            {formData.variants.map((v, idx) => {
                              const mPrice = Number(v.merchantPriceRupees) || 0;
                              const rPrice = Number(v.retailPriceRupees) || 0;
                              const mrp = Number(v.mrpRupees) || 0;
                              const marginPercent = rPrice > 0 ? (((rPrice - mPrice) / rPrice) * 100).toFixed(1) : "0.0";
                              const discountPercent = mrp > 0 ? (((mrp - rPrice) / mrp) * 100).toFixed(1) : "0.0";

                              return (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="p-4 bg-surface-secondary/30 border border-border rounded-2xl space-y-3"
                                >
                                  <div className="flex items-center justify-between border-b border-border pb-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-xs text-navy">Variant #{idx + 1}</span>
                                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface border border-border">
                                        {v.variantSku || "NO-SKU"}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <select
                                        value={v.status}
                                        onChange={(e) => updateVariant(idx, { status: e.target.value as "active" | "paused" | "discontinued" })}
                                        className="text-xs px-2 py-1 rounded-lg border border-border bg-surface"
                                      >
                                        <option value="active">Active</option>
                                        <option value="paused">Paused</option>
                                        <option value="discontinued">Discontinued</option>
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => removeVariant(idx)}
                                        className="text-text-muted hover:text-status-danger p-1 rounded"
                                        title="Remove variant"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <FormField label="Variant SKU" required error={formErrors[`variant_${idx}_sku`]}>
                                      <input
                                        type="text"
                                        required
                                        placeholder="e.g. LZG-CARE-0001-V1"
                                        value={v.variantSku}
                                        onChange={(e) => updateVariant(idx, { variantSku: e.target.value.toUpperCase() })}
                                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>

                                    <FormField label="Label / Specification" required error={formErrors[`variant_${idx}_label`]}>
                                      <input
                                        type="text"
                                        required
                                        placeholder="e.g. 50 ml Pocket Spray"
                                        value={v.label}
                                        onChange={(e) => updateVariant(idx, { label: e.target.value })}
                                        className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>

                                    <FormField label="Packaging / Unit">
                                      <input
                                        type="text"
                                        placeholder="e.g. Bottle, Pair, Box"
                                        value={v.pack || ""}
                                        onChange={(e) => updateVariant(idx, { pack: e.target.value })}
                                        className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <FormField
                                      label="Merchant Wholesale Price (₹)"
                                      required
                                      error={formErrors[`variant_${idx}_mprice`]}
                                      hint="Exclusive wholesale B2B price"
                                    >
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={v.merchantPriceRupees}
                                        onChange={(e) =>
                                          updateVariant(idx, {
                                            merchantPriceRupees: e.target.value === "" ? "" : parseFloat(e.target.value),
                                          })
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>

                                    <FormField
                                      label="Retail Selling Price (₹)"
                                      required
                                      error={formErrors[`variant_${idx}_rprice`]}
                                      hint="Suggested retail customer price"
                                    >
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={v.retailPriceRupees}
                                        onChange={(e) =>
                                          updateVariant(idx, {
                                            retailPriceRupees: e.target.value === "" ? "" : parseFloat(e.target.value),
                                          })
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>

                                    <FormField
                                      label="MRP (₹)"
                                      required
                                      error={formErrors[`variant_${idx}_mrp`]}
                                      hint="Max Retail Price printed on box"
                                    >
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={v.mrpRupees}
                                        onChange={(e) =>
                                          updateVariant(idx, {
                                            mrpRupees: e.target.value === "" ? "" : parseFloat(e.target.value),
                                          })
                                        }
                                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-border rounded-lg bg-surface"
                                      />
                                    </FormField>
                                  </div>

                                  {/* Pricing Margin & Discount Chips */}
                                  <div className="flex items-center justify-between text-xs pt-1 border-t border-border/60">
                                    <div className="flex items-center gap-3">
                                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                        Merchant Margin: {marginPercent}%
                                      </span>
                                      <span className="text-[11px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                        Retail Discount vs MRP: {discountPercent}%
                                      </span>
                                    </div>

                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setTierModalVariantIdx(idx)}
                                    >
                                      <Layers className="w-3.5 h-3.5 mr-1" />
                                      Tier Pricing ({v.tiers?.length || 0})
                                    </Button>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>
                      </div>
                    )}

                    {/* TAB 3: IMAGES & MEDIA */}
                    {activeTab === "images" && (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-navy">Product Imagery & Media</h3>
                          <p className="text-xs text-text-muted">
                            Multi-image upload (JPEG, PNG, WebP ≤ 5 MB). Drag / move up/down to set display order.
                          </p>
                        </div>

                        {formErrors.images && (
                          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 flex-shrink-0" />
                            <span>{formErrors.images}</span>
                          </div>
                        )}

                        {/* File Upload Box */}
                        <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center hover:border-orange transition-colors">
                          <Upload className="w-8 h-8 text-text-muted mx-auto mb-2 opacity-50" />
                          <p className="text-xs font-bold text-navy">Click to browse or drag & drop product photos</p>
                          <p className="text-[11px] text-text-muted mt-0.5">JPG, PNG, or WebP up to 5 MB per image.</p>
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageUpload}
                            className="hidden"
                            id="product-image-input"
                          />
                          <label
                            htmlFor="product-image-input"
                            className="inline-block mt-3 px-4 py-1.5 text-xs font-semibold bg-orange text-white rounded-xl cursor-pointer hover:bg-orange/90 transition-colors"
                          >
                            Select Images
                          </label>
                        </div>

                        {/* Uploaded Images List */}
                        <div className="space-y-3">
                          {formData.images.map((img, idx) => (
                            <div
                              key={img.publicId || idx}
                              className="p-3 bg-surface border border-border rounded-xl flex items-center gap-3"
                            >
                              <div className="w-14 h-14 rounded-lg border border-border overflow-hidden relative flex-shrink-0 bg-surface-secondary">
                                <Image src={img.url} alt={img.alt || "Product image"} fill className="object-cover" />
                              </div>

                              <div className="flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    placeholder="Required alt text describing this image..."
                                    value={img.alt}
                                    onChange={(e) => {
                                      const next = [...formData.images];
                                      next[idx].alt = e.target.value;
                                      updateField("images", next);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-border rounded-lg bg-surface focus:outline-none"
                                  />
                                  {img.isPrimary ? (
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-orange text-white rounded-md whitespace-nowrap">
                                      Primary
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setPrimaryImage(idx)}
                                      className="px-2 py-0.5 text-[10px] font-medium border border-border rounded-md hover:bg-surface-secondary whitespace-nowrap"
                                    >
                                      Make Primary
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveImage(idx, "up")}
                                  className="p-1 text-text-muted hover:text-navy disabled:opacity-30"
                                  title="Move Up"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === formData.images.length - 1}
                                  onClick={() => moveImage(idx, "down")}
                                  className="p-1 text-text-muted hover:text-navy disabled:opacity-30"
                                  title="Move Down"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteImage(idx)}
                                  className="p-1 text-text-muted hover:text-status-danger"
                                  title="Delete Image"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Phase 2 fields */}
                        <div className="pt-3 border-t border-border space-y-3">
                          <h4 className="text-xs font-bold text-navy uppercase tracking-wider">
                            Phase 2 Media (Tour & 3D AR)
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <FormField label="Video URL" hint="Vimeo or YouTube embed URL">
                              <input
                                type="url"
                                placeholder="https://..."
                                value={formData.videoUrl}
                                onChange={(e) => updateField("videoUrl", e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                              />
                            </FormField>
                            <FormField label="3D Model GLB URL" hint="GLB AR viewer asset (Coming soon)">
                              <input
                                type="url"
                                placeholder="https://..."
                                value={formData.model3dUrl}
                                onChange={(e) => updateField("model3dUrl", e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TAB 4: DETAILS */}
                    {activeTab === "details" && (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-navy">Product Details & Taxonomy</h3>
                          <p className="text-xs text-text-muted">
                            Rich specification attributes driven by category definition, bullet points, and SEO.
                          </p>
                        </div>

                        {/* Repeatable Key Features (Max 10) */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-navy uppercase tracking-wider">
                              Key Highlights & Features (Max 10)
                            </label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={addFeature}
                              disabled={formData.features.length >= 10}
                            >
                              <Plus className="w-3.5 h-3.5 mr-1" />
                              Add Bullet
                            </Button>
                          </div>

                          <div className="space-y-2">
                            {formData.features.map((feat, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <span className="font-mono text-xs text-text-muted w-4">{idx + 1}.</span>
                                <input
                                  type="text"
                                  maxLength={120}
                                  placeholder="e.g. Anti-static dust-repellent shield"
                                  value={feat}
                                  onChange={(e) => updateFeature(idx, e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeFeature(idx)}
                                  className="text-text-muted hover:text-status-danger p-1"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Category Attributes Driven Fields */}
                        {activeCategoryDef?.attributeDefinitions && activeCategoryDef.attributeDefinitions.length > 0 && (
                          <div className="p-4 bg-surface-secondary/30 border border-border rounded-2xl space-y-3">
                            <h4 className="text-xs font-bold text-navy uppercase tracking-wider">
                              Category Attributes ({activeCategoryDef.name})
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {activeCategoryDef.attributeDefinitions.map((attr) => (
                                <FormField key={attr.key} label={attr.label} required={attr.required}>
                                  {attr.type === "select" ? (
                                    <select
                                      value={(formData.attributes[attr.key] as string) || ""}
                                      onChange={(e) =>
                                        updateField("attributes", {
                                          ...formData.attributes,
                                          [attr.key]: e.target.value,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                                    >
                                      <option value="">Select {attr.label}...</option>
                                      {(attr.options || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt}
                                        </option>
                                      ))}
                                    </select>
                                  ) : attr.type === "boolean" ? (
                                    <div className="flex items-center gap-2 pt-1.5">
                                      <input
                                        type="checkbox"
                                        checked={!!formData.attributes[attr.key]}
                                        onChange={(e) =>
                                          updateField("attributes", {
                                            ...formData.attributes,
                                            [attr.key]: e.target.checked,
                                          })
                                        }
                                        className="rounded"
                                      />
                                      <span className="text-xs text-text-body">Yes / Applicable</span>
                                    </div>
                                  ) : (
                                    <input
                                      type={attr.type === "number" ? "number" : "text"}
                                      placeholder={attr.label}
                                      value={(formData.attributes[attr.key] as string | number) ?? ""}
                                      onChange={(e) =>
                                        updateField("attributes", {
                                          ...formData.attributes,
                                          [attr.key]: attr.type === "number" ? parseFloat(e.target.value) : e.target.value,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                                    />
                                  )}
                                </FormField>
                              ))}
                            </div>
                          </div>
                        )}

                        <FormField label="Usage Instructions / Formulation Notes">
                          <textarea
                            rows={3}
                            placeholder="Usage guidelines, ingredients, storage temperature..."
                            value={formData.usageInstructions}
                            onChange={(e) => updateField("usageInstructions", e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                          />
                        </FormField>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormField label="SEO Page Title">
                            <input
                              type="text"
                              placeholder="Meta title for search engines"
                              value={formData.seoTitle}
                              onChange={(e) => updateField("seoTitle", e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                            />
                          </FormField>
                          <FormField label="SEO Meta Description">
                            <input
                              type="text"
                              placeholder="Meta description for Google snippets"
                              value={formData.seoDescription}
                              onChange={(e) => updateField("seoDescription", e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border border-border rounded-lg bg-surface"
                            />
                          </FormField>
                        </div>
                      </div>
                    )}

                    {/* TAB 5: INVENTORY */}
                    {activeTab === "inventory" && (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-navy">Inventory & Stock Tracking</h3>
                          <p className="text-xs text-text-muted">
                            Setting opening stock creates an immutable StockLedger receipt entry audited with your admin ID.
                          </p>
                        </div>

                        <div className="space-y-3">
                          {formData.variants.map((v, idx) => (
                            <div
                              key={v.variantSku || idx}
                              className="p-3 bg-surface border border-border rounded-xl flex items-center justify-between gap-4"
                            >
                              <div>
                                <div className="font-semibold text-xs text-navy">{v.label || `Variant #${idx + 1}`}</div>
                                <div className="font-mono text-[11px] text-text-muted">{v.variantSku}</div>
                              </div>

                              <div className="flex items-center gap-4">
                                <label className="flex items-center gap-1.5 text-xs text-text-body cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={v.stockTracked}
                                    onChange={(e) => updateVariant(idx, { stockTracked: e.target.checked })}
                                    className="rounded"
                                  />
                                  Track Stock
                                </label>

                                <div className="w-32">
                                  <FormField label="Opening Stock (Qty)">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={v.openingStock ?? ""}
                                      onChange={(e) =>
                                        updateVariant(idx, {
                                          openingStock: e.target.value === "" ? "" : parseInt(e.target.value, 10),
                                        })
                                      }
                                      className="w-full px-2 py-1 text-xs font-mono border border-border rounded-lg bg-surface"
                                    />
                                  </FormField>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
                          <strong>Stock Ledger Audit Rule:</strong> Direct numeric updates to live stock are prohibited.
                          Opening stock specified above will issue a &ldquo;receipt&rdquo; ledger transaction. All ongoing adjustments
                          must be recorded via the Stock Ledger movement workflow.
                        </div>
                      </div>
                    )}

                    {/* TAB 6: TAX & RULES */}
                    {activeTab === "tax" && (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-navy">Statutory Tax & Procurement Rules</h3>
                          <p className="text-xs text-text-muted">
                            HSN codes, GST rates, Minimum Order Quantities (MOQ), and merchant trial privileges.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            label="HSN / SAC Code"
                            required
                            error={formErrors.hsn}
                            hint={HSN_MASTER[formData.hsn] || "Enter 4, 6, or 8 digits (e.g. 3402, 9001)"}
                          >
                            <input
                              type="text"
                              required
                              maxLength={8}
                              placeholder="e.g. 9001"
                              value={formData.hsn}
                              onChange={(e) => updateField("hsn", e.target.value.trim())}
                              className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                            />
                          </FormField>

                          <FormField label="GST Rate (%)" required>
                            <select
                              value={formData.gstRatePercent}
                              onChange={(e) => updateField("gstRatePercent", Number(e.target.value))}
                              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                            >
                              <option value={0}>0% (Exempt)</option>
                              <option value={5}>5%</option>
                              <option value={12}>12% (Standard Optical Lenses)</option>
                              <option value={18}>18% (Cleaners, Accessories)</option>
                              <option value={28}>28%</option>
                            </select>
                          </FormField>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            label="Product MOQ Override"
                            hint={`Blank = global setting (First: ${settings.firstOrderMinQty}, Repeat: ${settings.repeatOrderMinQty})`}
                          >
                            <input
                              type="number"
                              min="1"
                              placeholder="Optional min qty"
                              value={formData.minQtyOverride}
                              onChange={(e) =>
                                updateField("minQtyOverride", e.target.value === "" ? "" : parseInt(e.target.value, 10))
                              }
                              className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                            />
                          </FormField>

                          <FormField label="Catalogue Visibility">
                            <select
                              value={formData.visibility}
                              onChange={(e) => updateField("visibility", e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-border rounded-xl bg-surface focus:outline-none"
                            >
                              <option value="public">Public (General Visibility)</option>
                              <option value="merchants_only">Merchants Only (Login Required)</option>
                              <option value="verified_merchants_only">Verified Merchants Only (KYC Approved)</option>
                            </select>
                          </FormField>
                        </div>

                        <div className="space-y-3 pt-3 border-t border-border">
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.trialEligible}
                              disabled={!settings.trialEnabled}
                              onChange={(e) => updateField("trialEligible", e.target.checked)}
                              className="mt-0.5 rounded"
                            />
                            <div>
                              <div className="text-xs font-bold text-navy">Sample Trial Eligible</div>
                              <div className="text-[11px] text-text-muted">
                                Allow new unverified merchants to order sample units (max 10) for evaluation.
                                {!settings.trialEnabled && " (Disabled globally in Platform Settings)."}
                              </div>
                            </div>
                          </label>

                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.quotationRequired}
                              onChange={(e) => updateField("quotationRequired", e.target.checked)}
                              className="mt-0.5 rounded"
                            />
                            <div>
                              <div className="text-xs font-bold text-navy">Quotation Required</div>
                              <div className="text-[11px] text-text-muted">
                                Requires admin quotation review before order confirmation (custom/large orders).
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* TAB 7: PREVIEW */}
                    {activeTab === "preview" && (
                      <div className="space-y-4">
                        <div className="p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs">
                          <Eye className="w-4 h-4 inline mr-1" />
                          Simulated verified merchant preview as seen in the B2B portal.
                        </div>

                        <div className="max-w-md mx-auto p-4 bg-surface rounded-2xl border border-border shadow-md space-y-3">
                          <div className="aspect-video w-full bg-surface-secondary rounded-xl overflow-hidden relative border border-border">
                            {formData.images[0]?.url ? (
                              <Image
                                src={formData.images[0].url}
                                alt={formData.images[0].alt || formData.name}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex items-center justify-center h-full text-text-muted">
                                <ImageIcon className="w-8 h-8 opacity-40" />
                              </div>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-orange">
                              {formData.brand || "BRAND"}
                            </span>
                            <h4 className="text-sm font-bold text-navy">{formData.name || "Product Name"}</h4>
                            {formData.tagline && <p className="text-xs text-text-muted italic">{formData.tagline}</p>}
                          </div>

                          <div className="p-3 bg-surface-secondary/40 rounded-xl space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-text-muted">Verified Merchant Price:</span>
                              <span className="text-sm font-bold text-navy">
                                {formData.variants[0]?.merchantPriceRupees
                                  ? `₹${formData.variants[0].merchantPriceRupees}`
                                  : "₹0.00"}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-text-muted">
                              <span>Suggested Retail:</span>
                              <span>
                                {formData.variants[0]?.retailPriceRupees
                                  ? `₹${formData.variants[0].retailPriceRupees}`
                                  : "₹0.00"}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-text-muted">
                              <span>Printed MRP:</span>
                              <span className="line-through">
                                {formData.variants[0]?.mrpRupees ? `₹${formData.variants[0].mrpRupees}` : "₹0.00"}
                              </span>
                            </div>
                          </div>

                          {formData.features.length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[11px] font-bold text-navy">Features:</span>
                              <ul className="text-xs text-text-muted list-disc list-inside space-y-0.5">
                                {formData.features.map((f, i) => (
                                  <li key={i}>{f}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TAB 8: VERSIONS */}
                    {activeTab === "versions" && editingProduct && (
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-bold text-navy">Catalogue Version History</h3>
                          <p className="text-xs text-text-muted">
                            Historical snapshots captured when active products undergo specification, price, or tax adjustments.
                          </p>
                        </div>

                        {loadingVersions ? (
                          <div className="py-8 flex justify-center text-text-muted">
                            <Loader2 className="w-6 h-6 animate-spin text-orange mr-2" />
                            Loading version history...
                          </div>
                        ) : versions.length === 0 ? (
                          <div className="py-8 text-center text-text-muted text-xs">
                            No archived versions yet for this product.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {versions.map((ver) => (
                              <div
                                key={ver._id}
                                className="p-3 bg-surface border border-border rounded-xl flex items-center justify-between"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-xs text-navy">Version #{ver.versionNumber}</span>
                                    <span className="text-[11px] text-text-muted">
                                      {new Date(ver.createdAt).toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="text-xs text-text-muted mt-0.5">{ver.reason || "Specification update"}</p>
                                </div>

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRestoreVersion(ver.versionNumber)}
                                >
                                  Restore This Version
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Sheet Footer (No animations on Save/Publish buttons) */}
              <div className="p-4 border-t border-border bg-surface flex items-center justify-between">
                <div>
                  {editingProduct && formData.status === "active" && (
                    <input
                      type="text"
                      placeholder="Reason for change (audited)..."
                      value={formData.updateReason}
                      onChange={(e) => updateField("updateReason", e.target.value)}
                      className="px-3 py-1.5 text-xs border border-border rounded-xl w-64 focus:outline-none"
                    />
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Button type="button" variant="ghost" onClick={handleCloseSheet} disabled={saving || publishing}>
                    Cancel
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleSave("draft")}
                    isLoading={saving}
                    disabled={publishing}
                  >
                    Save as Draft
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleSave("active")}
                    isLoading={publishing}
                    disabled={saving}
                  >
                    {editingProduct?.status === "active" ? "Save Changes" : "Publish Product"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Tiered Pricing Modal --- */}
      {tierModalVariantIdx !== null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-navy">
                Tiered Wholesale Pricing: {formData.variants[tierModalVariantIdx]?.variantSku}
              </h3>
              <button
                type="button"
                onClick={() => setTierModalVariantIdx(null)}
                className="text-text-muted hover:text-navy p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-text-muted">
              Add quantity thresholds where verified merchants unlock lower wholesale unit prices.
            </p>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {(formData.variants[tierModalVariantIdx]?.tiers || []).map((t, tIdx) => (
                <div key={tIdx} className="flex items-center gap-2">
                  <span className="text-xs text-text-muted">≥</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="Min Qty"
                    value={t.minQty}
                    onChange={(e) => {
                      const nextTiers = [...(formData.variants[tierModalVariantIdx]?.tiers || [])];
                      nextTiers[tIdx].minQty = parseInt(e.target.value, 10) || 1;
                      updateVariant(tierModalVariantIdx, { tiers: nextTiers });
                    }}
                    className="w-24 px-2 py-1 text-xs font-mono border border-border rounded-lg"
                  />
                  <span className="text-xs text-text-muted">Units @ ₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Price ₹"
                    value={paiseToRupees(t.pricePaise)}
                    onChange={(e) => {
                      const nextTiers = [...(formData.variants[tierModalVariantIdx]?.tiers || [])];
                      nextTiers[tIdx].pricePaise = Math.round(parseFloat(e.target.value || "0") * 100);
                      updateVariant(tierModalVariantIdx, { tiers: nextTiers });
                    }}
                    className="w-28 px-2 py-1 text-xs font-mono border border-border rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nextTiers = (formData.variants[tierModalVariantIdx]?.tiers || []).filter(
                        (_, i) => i !== tIdx
                      );
                      updateVariant(tierModalVariantIdx, { tiers: nextTiers });
                    }}
                    className="text-status-danger hover:opacity-80 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const currentTiers = formData.variants[tierModalVariantIdx]?.tiers || [];
                const lastTier = currentTiers[currentTiers.length - 1];
                const newMinQty = lastTier ? lastTier.minQty + 50 : 50;
                const newPrice = lastTier
                  ? Math.max(0, lastTier.pricePaise - 500)
                  : Math.round(Number(formData.variants[tierModalVariantIdx]?.merchantPriceRupees || 0) * 100 * 0.95);

                updateVariant(tierModalVariantIdx, {
                  tiers: [...currentTiers, { minQty: newMinQty, pricePaise: newPrice }],
                });
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Tier
            </Button>

            <div className="flex justify-end pt-3 border-t border-border">
              <Button type="button" variant="primary" onClick={() => setTierModalVariantIdx(null)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* --- Add Brand Modal --- */}
      {isAddBrandOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy">Add Brand</h3>
              <button
                type="button"
                onClick={() => setIsAddBrandOpen(false)}
                className="text-text-muted hover:text-navy p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBrandInline} className="space-y-3">
              <FormField label="Brand Name" required>
                <input
                  type="text"
                  required
                  placeholder="e.g. OptiClear"
                  value={newBrandName}
                  onChange={(e) => {
                    setNewBrandName(e.target.value);
                    if (!newBrandPrefix) {
                      setNewBrandPrefix(e.target.value.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase());
                    }
                  }}
                  className="w-full px-3 py-2 text-xs border border-border rounded-xl"
                />
              </FormField>

              <FormField label="SKU Prefix (2-6 letters)" hint="e.g. OPT">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="OPT"
                  value={newBrandPrefix}
                  onChange={(e) => setNewBrandPrefix(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs font-mono border border-border rounded-xl"
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddBrandOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Brand
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CSV Import Modal --- */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-navy">Bulk Product CSV Import</h3>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-text-muted hover:text-navy p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Upload CSV containing SKU, prices, variants, HSN, and GST.</span>
              <a
                href="/api/admin/products/export?template=true"
                download
                className="text-orange font-bold hover:underline flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Download Template
              </a>
            </div>

            {/* File Upload */}
            <div className="border border-dashed border-border rounded-xl p-4 text-center">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvDryRun}
                className="hidden"
                id="csv-file-input"
              />
              <label
                htmlFor="csv-file-input"
                className="inline-block px-4 py-2 text-xs font-semibold bg-surface border border-border hover:bg-surface-secondary text-text-body rounded-xl cursor-pointer"
              >
                Choose CSV File for Dry Run
              </label>
            </div>

            {/* Dry Run Preview */}
            {importing && (
              <div className="py-6 flex items-center justify-center text-text-muted text-xs">
                <Loader2 className="w-5 h-5 animate-spin mr-2 text-orange" />
                Validating CSV rows...
              </div>
            )}

            {importDryRunResult && !importing && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Valid: {importDryRunResult.validCount}
                  </span>
                  <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    Errors: {importDryRunResult.errorCount}
                  </span>
                </div>

                {importDryRunResult.errors?.length > 0 && (
                  <div className="max-h-36 overflow-y-auto border border-rose-200 bg-rose-50/50 rounded-xl p-2 text-xs space-y-1">
                    {importDryRunResult.errors.map((err, i: number) => (
                      <div key={i} className="text-rose-800">
                        <strong>Row {err.row} ({err.sku}):</strong> {err.errors?.join(", ")}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsImportModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleCommitCsvImport}
                disabled={!importDryRunResult || importDryRunResult.errorCount > 0 || importing}
              >
                Commit Import
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* --- Confirm Exit Unsaved Changes --- */}
      <ConfirmDialog
        isOpen={showExitConfirm}
        title="Unsaved Changes"
        message="You have unsaved changes in this product. Your work has been autosaved locally, but exiting without saving will not update the server."
        confirmLabel="Exit Anyway"
        cancelLabel="Continue Editing"
        onConfirm={() => {
          setShowExitConfirm(false);
          setIsSheetOpen(false);
        }}
        onCancel={() => setShowExitConfirm(false)}
      />

      {/* --- Delete / Discontinue Confirm Dialog --- */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title={deleteTarget?.isDraft ? "Delete Draft Product" : "Discontinue Product"}
        message={
          deleteTarget?.isDraft
            ? `Permanently delete draft product '${deleteTarget?.sku}' (${deleteTarget?.name})? This cannot be undone.`
            : `Mark '${deleteTarget?.sku}' (${deleteTarget?.name}) as discontinued? It will be soft-deleted and removed from the active merchant catalogue.`
        }
        confirmLabel={deleteTarget?.isDraft ? "Delete Draft" : "Discontinue"}
        variant="destructive"
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* --- Restore Version Confirm Dialog --- */}
      <ConfirmDialog
        isOpen={restoreVersionTarget !== null}
        title="Restore Product Version"
        message={`Restore catalogue specifications to Version #${restoreVersionTarget}? This creates a new version audit snapshot.`}
        confirmLabel="Restore Version"
        onConfirm={executeRestoreVersion}
        onCancel={() => setRestoreVersionTarget(null)}
      />
    </div>
  );
}
