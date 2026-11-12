"use client";

import { FormField } from "@/components/ui/FormField";
import { MerchantSignupFormData } from "../types";

interface Step2Props {
  formData: MerchantSignupFormData;
  setFormData: React.Dispatch<React.SetStateAction<MerchantSignupFormData>>;
  fieldErrors?: Record<string, string>;
}

export function Step2AuthorizedPerson({
  formData,
  setFormData,
  fieldErrors = {},
}: Step2Props) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E4E8EF] pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2C4868]">
          Step 2 of 6
        </span>
        <h2 className="text-xl sm:text-2xl font-black text-[#002050] tracking-tight mt-0.5">
          Authorized Signatory &amp; Owner
        </h2>
        <p className="text-xs sm:text-sm text-[#6B7A90] mt-1">
          Designate the primary optical practice representative authorized to
          order and authorize dispatches.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Full Name"
          required
          id="owner-name"
          error={
            fieldErrors["authorizedPerson.fullName"] || fieldErrors.ownerFullName
          }
        >
          <input
            id="owner-name"
            name="ownerFullName"
            type="text"
            required
            placeholder="Dr. Rajesh Patel"
            value={formData.ownerFullName}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, ownerFullName: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors["authorizedPerson.fullName"] ||
              fieldErrors.ownerFullName
                ? "border-[#D64545]"
                : "border-[#E4E8EF]"
            }`}
          />
        </FormField>

        <FormField
          label="Designation / Role"
          required
          id="owner-role"
          error={
            fieldErrors["authorizedPerson.role"] || fieldErrors.ownerRole
          }
        >
          <input
            id="owner-role"
            name="ownerRole"
            type="text"
            required
            placeholder="Proprietor / Chief Optometrist / Store Manager"
            value={formData.ownerRole}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, ownerRole: e.target.value }))
            }
            className={`w-full px-4 py-2.5 rounded-xl border text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition ${
              fieldErrors["authorizedPerson.role"] || fieldErrors.ownerRole
                ? "border-[#D64545]"
                : "border-[#E4E8EF]"
            }`}
          />
        </FormField>
      </div>

      <FormField label="Date of Birth (Optional)" id="owner-dob">
        <input
          id="owner-dob"
          name="ownerDob"
          type="date"
          value={formData.ownerDob}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, ownerDob: e.target.value }))
          }
          className="w-full sm:w-1/2 px-4 py-2.5 rounded-xl border border-[#E4E8EF] text-[#002050] text-sm focus:outline-none focus:ring-2 focus:ring-[#F26A21] bg-[#F5F8FC] focus:bg-white transition"
        />
      </FormField>

      <div className="pt-2">
        <label className="flex items-center gap-3 cursor-pointer text-sm font-semibold text-[#002050]">
          <input
            type="checkbox"
            checked={formData.isOwner}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, isOwner: e.target.checked }))
            }
            className="w-4 h-4 rounded text-[#F26A21] focus:ring-[#F26A21]"
          />
          <span>This person is the primary business owner / proprietor</span>
        </label>
      </div>
    </div>
  );
}
