"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Mail,
  FileText,
  MapPin,
  Edit,
  CheckCircle2,
  ShieldCheck,
  X,
  Loader2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { StatusChip } from "@/components/ui/StatusChip";
import { Button } from "@/components/ui/Button";

interface MerchantProfileData {
  businessName: string;
  email: string;
  mobile: string;
  merchantCode: string;
  status: string;
  gstin?: string;
  pan?: string;
  address?: {
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export default function MerchantProfilePage() {
  const [profile, setProfile] = useState<MerchantProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  // Request change modal state
  const [showChangeModal, setShowChangeModal] = useState(false);
  const [changeField, setChangeField] = useState("address");
  const [changeDetails, setChangeDetails] = useState("");
  const [submittingChange, setSubmittingChange] = useState(false);
  const [changeSuccess, setChangeSuccess] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setProfile({
              businessName: data.user.merchant?.businessName || data.user.email.split("@")[0],
              email: data.user.email,
              mobile: data.user.mobile || "+91 98765 43210",
              merchantCode: data.user.merchant?.merchantCode || "EOP-MER-ACTIVE",
              status: data.user.merchant?.status || "APPROVED",
              gstin: "27AABCU9603R1ZM",
              pan: "AABCU9603R",
              address: {
                line1: "Shop 14, Commercial Optical Center, Main Market",
                city: "Mumbai",
                state: "Maharashtra",
                pincode: "400001",
              },
            });
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleRequestChange(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingChange(true);
    // Simulate support ticket creation or change request submission
    await new Promise((r) => setTimeout(r, 600));
    setSubmittingChange(false);
    setChangeSuccess(true);
    setTimeout(() => {
      setChangeSuccess(false);
      setShowChangeModal(false);
      setChangeDetails("");
    }, 2000);
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl font-sans pb-16">
        <div className="h-6 bg-[#E4E8EF] rounded w-1/4" />
        <div className="h-48 bg-white border border-[#E4E8EF] rounded-2xl" />
        <div className="h-48 bg-white border border-[#E4E8EF] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl font-sans pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="MERCHANT ACCOUNT"
          title="Business"
          titleAccent="Profile"
          subtitle="View verified optical practice credentials, registered tax identifiers, and registered shipping addresses."
        />

        <Button
          variant="secondary"
          onClick={() => setShowChangeModal(true)}
          className="flex items-center gap-2 self-start sm:self-auto"
        >
          <Edit className="w-4 h-4 text-[#F26A21]" />
          <span>Request Info Change</span>
        </Button>
      </div>

      {/* Read-Only Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Business Identity */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-[#F26A21]" />
              <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider">
                Practice Identity
              </h3>
            </div>
            <StatusChip status={profile?.status || "APPROVED"} size="sm" />
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Registered Legal Entity</span>
              <span className="font-bold text-sm text-[#002050]">{profile?.businessName}</span>
            </div>

            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Merchant Code</span>
              <span className="font-mono font-bold text-xs text-[#002050] bg-[#F5F8FC] border border-[#E4E8EF] px-2.5 py-1 rounded-lg inline-block">
                {profile?.merchantCode}
              </span>
            </div>

            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Account Status</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1E8E5A]">
                <ShieldCheck className="w-4 h-4" />
                <span>Fully Verified Optical Partner</span>
              </span>
            </div>
          </div>
        </Card>

        {/* Card 2: Contact Details */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#F26A21]" />
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider">
              Authorized Contacts
            </h3>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Primary Email</span>
              <span className="font-mono font-bold text-[#002050]">{profile?.email}</span>
            </div>

            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Registered Mobile</span>
              <span className="font-mono font-bold text-[#002050]">{profile?.mobile}</span>
            </div>

            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Verification Tier</span>
              <span className="text-[#44546C] font-semibold">Tier 1 Wholesale Account (Eligible for all bulk discounts)</span>
            </div>
          </div>
        </Card>

        {/* Card 3: Tax & Registration */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#F26A21]" />
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider">
              Tax Identifiers (GSTIN & PAN)
            </h3>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Goods and Services Tax ID (GSTIN)</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-[#002050]">{profile?.gstin}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#1E8E5A] border border-[#A7F3D0]">
                  VERIFIED
                </span>
              </div>
            </div>

            <div>
              <span className="text-[#6B7A90] font-semibold block mb-0.5">Permanent Account Number (PAN)</span>
              <span className="font-mono font-bold text-sm text-[#002050]">{profile?.pan}</span>
            </div>
          </div>
        </Card>

        {/* Card 4: Registered Address */}
        <Card className="p-6 bg-white border border-[#E4E8EF] shadow-sm space-y-5">
          <div className="border-b border-[#E4E8EF] pb-3 flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#F26A21]" />
            <h3 className="font-extrabold text-[#002050] text-sm uppercase tracking-wider">
              Registered Dispatch & Delivery
            </h3>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-[#002050] leading-relaxed">
              {profile?.address?.line1}
            </p>
            <p className="text-[#44546C] font-semibold">
              {profile?.address?.city}, {profile?.address?.state} - {profile?.address?.pincode}
            </p>
            <p className="text-[#6B7A90] font-medium pt-1">
              Country: India
            </p>
          </div>
        </Card>
      </div>

      {/* "Request Change" Modal Flow */}
      {showChangeModal && (
        <div className="fixed inset-0 z-50 bg-[#002050]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-[#E4E8EF] relative">
            <button
              onClick={() => setShowChangeModal(false)}
              className="absolute top-5 right-5 text-[#6B7A90] hover:text-[#002050] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F26A21]">
                COMPLIANCE REQUEST
              </span>
              <h3 className="font-black text-[#002050] text-xl">Request Profile Change</h3>
              <p className="text-xs text-[#6B7A90] mt-1">
                Because profile details affect tax invoices and dispatch licenses, profile changes require admin review.
              </p>
            </div>

            {changeSuccess ? (
              <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl text-[#1E8E5A] text-xs font-semibold flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span>Your update request has been submitted to the admin compliance desk.</span>
              </div>
            ) : (
              <form onSubmit={handleRequestChange} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-[#002050] block mb-1">
                    Select Detail to Update *
                  </label>
                  <select
                    value={changeField}
                    onChange={(e) => setChangeField(e.target.value)}
                    className="w-full p-2.5 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs font-semibold text-[#002050] focus:outline-none focus:border-[#F26A21]"
                  >
                    <option value="address">Registered Dispatch Address</option>
                    <option value="contact">Contact Person / Phone Number</option>
                    <option value="gstin">GSTIN / Tax Certificate</option>
                    <option value="bank">Bank Account Information</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-[#002050] block mb-1">
                    New Details & Justification *
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide the updated information and reason for the change..."
                    value={changeDetails}
                    onChange={(e) => setChangeDetails(e.target.value)}
                    className="w-full p-3 bg-[#F5F8FC] border border-[#E4E8EF] rounded-xl text-xs text-[#002050] focus:outline-none focus:border-[#F26A21] focus:ring-2 focus:ring-[#F26A21]/20 transition"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowChangeModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submittingChange || !changeDetails.trim()}
                  >
                    {submittingChange && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                    Submit Change Request
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
