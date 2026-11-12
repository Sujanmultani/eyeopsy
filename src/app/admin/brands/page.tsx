"use client";

import { useEffect, useState } from "react";
import { Tag, Plus, CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusChip } from "@/components/ui/StatusChip";
import { FormField } from "@/components/ui/FormField";

interface BrandItem {
  _id: string;
  name: string;
  slug: string;
  prefix: string;
  description?: string;
  status: string;
}

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [prefix, setPrefix] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBrands();
  }, []);

  async function loadBrands() {
    try {
      const res = await fetch("/api/admin/brands");
      if (!res.ok) throw new Error("Failed to load brands");
      const data = await res.json();
      setBrands(data.brands || []);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to load brands");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateBrand(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          prefix: prefix.trim().toUpperCase() || undefined,
          description: description.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create brand");
      }

      setToast("Brand created successfully");
      setIsModalOpen(false);
      setName("");
      setPrefix("");
      setDescription("");
      await loadBrands();
      setTimeout(() => setToast(null), 3000);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to create brand");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Master"
        subtitle="Manage registered optical brands and SKU sequence prefixes"
        action={
          <Button
            type="button"
            variant="primary"
            onClick={() => {
              setError(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Brand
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
            Loading brands...
          </div>
        ) : brands.length === 0 ? (
          <div className="py-12 text-center text-text-muted">
            <Tag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-semibold text-text-body">No brands created yet</p>
            <p className="text-sm mt-1">Add your first brand to assign SKUs and catalogues.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-secondary/40 border-b border-border text-xs font-semibold uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3">Brand Name</th>
                  <th className="px-4 py-3">SKU Prefix</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {brands.map((b) => (
                  <tr key={b._id} className="hover:bg-surface-secondary/20 transition-colors">
                    <td className="px-4 py-3 font-semibold text-navy">{b.name}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono px-2 py-0.5 rounded bg-surface-secondary text-xs border border-border">
                        {b.prefix}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{b.slug}</td>
                    <td className="px-4 py-3 text-text-body text-xs max-w-xs truncate">
                      {b.description || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-navy tracking-tight">Add New Brand</h3>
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

            <form onSubmit={handleCreateBrand} className="space-y-4">
              <FormField label="Brand Name" required>
                <input
                  type="text"
                  required
                  placeholder="e.g. LENZGLOW"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!prefix) {
                      setPrefix(e.target.value.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase());
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                />
              </FormField>

              <FormField label="SKU Prefix (2-6 letters)" hint="Used when generating product SKUs (e.g. LZG, LAB)">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. LZG"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                />
              </FormField>

              <FormField label="Description" hint="Optional summary">
                <textarea
                  rows={2}
                  placeholder="Specialty ophthalmic products..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-border rounded-xl focus:ring-2 focus:ring-orange focus:outline-none"
                />
              </FormField>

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
                  Create Brand
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
