"use client";

import { useEffect, useState } from "react";
import { Layers, Plus, CheckCircle2, AlertCircle, Loader2, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { FormField } from "@/components/ui/FormField";

interface AttributeDef {
  key: string;
  label: string;
  type: "text" | "select" | "number" | "boolean";
  options?: string[];
  required?: boolean;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  parentId: string | null;
  sortOrder: number;
  status: string;
  hsnDefault?: string;
  attributeDefinitions?: AttributeDef[];
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [hsnDefault, setHsnDefault] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [attributes, setAttributes] = useState<AttributeDef[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const res = await fetch("/api/admin/categories");
      if (!res.ok) throw new Error("Failed to load categories");
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function addAttributeRow() {
    setAttributes([
      ...attributes,
      { key: "", label: "", type: "text", options: [], required: false },
    ]);
  }

  function removeAttributeRow(index: number) {
    setAttributes(attributes.filter((_, i) => i !== index));
  }

  function updateAttribute(index: number, updates: Partial<AttributeDef>) {
    setAttributes(
      attributes.map((attr, i) => (i === index ? { ...attr, ...updates } : attr))
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const generatedSlug = slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const cleanAttributes = attributes
        .filter((a) => a.key.trim() && a.label.trim())
        .map((a) => ({
          ...a,
          key: a.key.trim(),
          label: a.label.trim(),
          options: a.type === "select" ? (a.options || []) : [],
        }));

      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: generatedSlug,
          sortOrder: Number(sortOrder),
          hsnDefault: hsnDefault.trim() || undefined,
          attributeDefinitions: cleanAttributes,
          status: "active",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create category");

      setToast("Category created successfully!");
      setName("");
      setSlug("");
      setHsnDefault("");
      setSortOrder(0);
      setAttributes([]);
      setIsModalOpen(false);
      await loadCategories();
      setTimeout(() => setToast(null), 3000);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Category & Attribute Master"
        subtitle="Organize optical catalogue taxonomy and custom filter attributes"
        action={
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setName("");
              setSlug("");
              setHsnDefault("");
              setSortOrder(categories.length + 1);
              setAttributes([]);
              setError(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Category
          </Button>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        {loading ? (
          <div className="py-12 flex justify-center items-center text-text-muted">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="py-12 text-center text-text-muted">
            <Layers className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-semibold text-text-body">No categories created</p>
            <p className="text-sm mt-1">Create categories to structure your optical catalogue.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-secondary/40 border-b border-border text-xs font-semibold uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Category Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Default HSN</th>
                  <th className="px-4 py-3">Attributes</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {categories.map((c) => (
                  <tr key={c._id} className="hover:bg-surface-secondary/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{c.sortOrder}</td>
                    <td className="px-4 py-3 font-semibold text-navy">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{c.slug}</td>
                    <td className="px-4 py-3 font-mono text-xs text-text-body">{c.hsnDefault || "—"}</td>
                    <td className="px-4 py-3">
                      {c.attributeDefinitions && c.attributeDefinitions.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {c.attributeDefinitions.map((attr) => (
                            <span
                              key={attr.key}
                              className="px-2 py-0.5 rounded text-[11px] bg-surface-secondary border border-border"
                            >
                              {attr.label} ({attr.type})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-text-muted">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-lg font-bold text-navy tracking-tight">Add New Category</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-text-muted hover:text-navy p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <FormField label="Category Name" required>
                <input
                  type="text"
                  required
                  placeholder="e.g. Single Vision Stock Lenses"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Slug" required>
                  <input
                    type="text"
                    required
                    placeholder="single-vision-lenses"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                  />
                </FormField>
                <FormField label="Default HSN" hint="e.g. 9001 for lenses, 3402 for cleaners">
                  <input
                    type="text"
                    placeholder="9001"
                    maxLength={8}
                    value={hsnDefault}
                    onChange={(e) => setHsnDefault(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                  />
                </FormField>
              </div>

              {/* Custom Attribute Definitions */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-navy uppercase tracking-wider">
                    Custom Attribute Definitions
                  </label>
                  <Button type="button" variant="ghost" size="sm" onClick={addAttributeRow}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add Attribute
                  </Button>
                </div>
                <p className="text-[11px] text-text-muted">
                  Define attributes (e.g. refractive_index, coating) that merchants can filter by in the catalogue.
                </p>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {attributes.map((attr, idx) => (
                    <div key={idx} className="p-3 bg-surface-secondary/40 border border-border rounded-xl space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="key (e.g. coating)"
                          value={attr.key}
                          onChange={(e) => updateAttribute(idx, { key: e.target.value })}
                          className="px-2 py-1 text-xs font-mono border border-border rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Label (e.g. Coating)"
                          value={attr.label}
                          onChange={(e) => updateAttribute(idx, { label: e.target.value })}
                          className="px-2 py-1 text-xs border border-border rounded-lg"
                        />
                        <div className="flex items-center gap-1">
                          <select
                            value={attr.type}
                            onChange={(e) =>
                              updateAttribute(idx, {
                                type: e.target.value as "text" | "select" | "number" | "boolean",
                              })
                            }
                            className="px-2 py-1 text-xs border border-border rounded-lg w-full bg-surface"
                          >
                            <option value="text">Text</option>
                            <option value="select">Dropdown</option>
                            <option value="number">Number</option>
                            <option value="boolean">Yes/No</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeAttributeRow(idx)}
                            className="text-status-danger hover:opacity-80 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {attr.type === "select" && (
                        <input
                          type="text"
                          placeholder="Options comma-separated (e.g. HMC, Blue-Shield, UV400)"
                          value={(attr.options || []).join(", ")}
                          onChange={(e) =>
                            updateAttribute(idx, {
                              options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                            })
                          }
                          className="w-full px-2 py-1 text-xs border border-border rounded-lg"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={saving}>
                  Save Category
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
