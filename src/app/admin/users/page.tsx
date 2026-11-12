"use client";

import { useEffect, useState } from "react";
import {
  UserPlus,
  CheckCircle2,
  Mail,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";

interface AdminUserItem {
  id: string;
  email: string;
  adminRole: "super_admin" | "operations" | "accounts" | "support";
  status: "active" | "suspended";
  lastLoginAt?: string;
  createdAt: string;
  forcePasswordReset?: boolean;
}

export default function AdminUsersManagementPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [roleInput, setRoleInput] = useState<"super_admin" | "operations" | "accounts" | "support">("operations");
  const [tempPasswordInput, setTempPasswordInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/users");
        if (res.ok && active) {
          const data = await res.json();
          setUsers(data.admins || []);
        }
      } catch {
        // ignore
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function fetchUsers() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.admins || []);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailInput.trim(),
          adminRole: roleInput,
          tempPassword: tempPasswordInput,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create administrator");
      }

      setToastMessage(`Administrator invited successfully with temporary password.`);
      setCreateModalOpen(false);
      setEmailInput("");
      setTempPasswordInput("");
      fetchUsers();
    } catch (err: unknown) {
      setErrorMessage((err as Error).message || "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRoleChange(userId: string, newRole: string) {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminRole: newRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update role");
      }
      setToastMessage("Role updated successfully.");
      fetchUsers();
    } catch (err: unknown) {
      setToastMessage("Error: " + ((err as Error).message || "Failed to update role"));
    }
  }

  async function handleStatusToggle(userId: string, currentStatus: string) {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
      }
      setToastMessage(`Admin user ${newStatus === "active" ? "activated" : "suspended"}.`);
      fetchUsers();
    } catch (err: unknown) {
      setToastMessage("Error: " + ((err as Error).message || "Failed to update status"));
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          eyebrow="SYSTEM SECURITY & RBAC"
          title="Admin Users"
          titleAccent="Directory"
          subtitle="Manage administrative privileges, assign role-based permissions, and audit access credentials."
        />
        <Button onClick={() => setCreateModalOpen(true)} variant="primary" className="flex-shrink-0">
          <UserPlus className="w-4 h-4 mr-2" /> Invite Administrator
        </Button>
      </div>

      {toastMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Admins Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading administrative personnel...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Admin Email</th>
                  <th className="py-3.5 px-4">Current Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Last Login</th>
                  <th className="py-3.5 px-4">First Login Flag</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {users.map((admin) => (
                  <tr key={admin.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#002050] flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{admin.email}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={admin.adminRole}
                        onChange={(e) => handleRoleChange(admin.id, e.target.value)}
                        className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[#002050] focus:outline-none"
                      >
                        <option value="super_admin">Super Admin (All Permissions)</option>
                        <option value="operations">Operations (Catalogue, Orders, KYC)</option>
                        <option value="accounts">Accounts (Payments, Refunds, Invoices)</option>
                        <option value="support">Support (Read-Only Support Desk)</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          admin.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {admin.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono text-slate-400">
                      {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : "Never"}
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      {admin.forcePasswordReset ? (
                        <span className="text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-md">
                          Must change pass
                        </span>
                      ) : (
                        <span className="text-slate-400">Established</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleStatusToggle(admin.id, admin.status)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                          admin.status === "active"
                            ? "text-rose-600 hover:bg-rose-50"
                            : "text-emerald-600 hover:bg-emerald-50"
                        }`}
                      >
                        {admin.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite/Create Admin Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setCreateModalOpen(false)}
          />

          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-slate-200 z-10 animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-[#002050]">Invite Administrator</h3>
            <p className="text-xs text-slate-500 mt-1">
              Creates a privileged admin record. The administrator will be forced to change their password on first login.
            </p>

            {errorMessage && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleCreateAdmin} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin.colleague@eyeopsy.com"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  RBAC Role
                </label>
                <select
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value as AdminUserItem["adminRole"])}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-white font-semibold"
                >
                  <option value="operations">Operations (Catalogue, Orders, KYC)</option>
                  <option value="accounts">Accounts (Payments, Refunds, Invoices, Reports)</option>
                  <option value="support">Support (Read-only Support Desk)</option>
                  <option value="super_admin">Super Admin (Unrestricted Privileges)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Temporary Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={tempPasswordInput}
                  onChange={(e) => setTempPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F26A21]"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-2">
                <Button variant="outline" type="button" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Inviting..." : "Create Admin User"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
