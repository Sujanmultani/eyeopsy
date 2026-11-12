"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface SignupSuccessProps {
  submittedAppId: string;
}

export function SignupSuccess({ submittedAppId }: SignupSuccessProps) {
  return (
    <main className="flex-1 flex items-center justify-center p-4 py-16">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-xl border border-[#E4E8EF] p-8 sm:p-10 space-y-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 bg-[#ECFDF5] text-[#1E8E5A] rounded-full flex items-center justify-center mx-auto border border-[#A7F3D0]">
            <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#002050] tracking-tight">
            Application Submitted!
          </h1>
          <p className="text-sm text-[#44546C] leading-relaxed">
            Your optical dispensary registration has been received and is
            currently queued for review by our compliance desk.
          </p>
        </div>

        {/* Application ID Card */}
        <div className="bg-[#F5F8FC] p-5 rounded-2xl border border-[#E4E8EF] text-center space-y-1">
          <div className="text-xs uppercase font-bold tracking-widest text-[#2C4868]">
            YOUR UNIQUE APPLICATION ID
          </div>
          <div className="font-mono text-xl sm:text-2xl font-black text-[#F26A21] tracking-wider">
            {submittedAppId}
          </div>
          <p className="text-xs text-[#6B7A90] pt-1">
            Save this ID to monitor your verification status in real time.
          </p>
        </div>

        {/* What-Happens-Next Timeline */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#002050]">
            What Happens Next
          </h3>

          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5F8FC] border border-[#E4E8EF]">
              <div className="w-6 h-6 rounded-full bg-[#1E8E5A] text-white flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                ✓
              </div>
              <div className="text-xs sm:text-sm">
                <span className="font-bold text-[#002050] block">
                  1. Application Received (Completed)
                </span>
                <span className="text-[#6B7A90]">
                  Your details and documents are securely encrypted.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]">
              <div className="w-6 h-6 rounded-full bg-[#D98A00] text-white flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                2
              </div>
              <div className="text-xs sm:text-sm">
                <span className="font-bold text-[#002050] block">
                  2. Compliance Document Review (24 to 48 Hours)
                </span>
                <span className="text-slate-600">
                  Our optical verification team validates your GSTIN, Shop
                  Establishment, and optical credentials.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-[#E4E8EF]">
              <div className="w-6 h-6 rounded-full bg-[#E4E8EF] text-[#6B7A90] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                3
              </div>
              <div className="text-xs sm:text-sm">
                <span className="font-bold text-[#002050] block">
                  3. Merchant Code Activation
                </span>
                <span className="text-[#6B7A90]">
                  Receive your official code (EOP-MER-XXXXX) via email &amp; SMS
                  to unlock bulk dispensary discounts.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href={`/merchant/application-status?appId=${submittedAppId}`}
            className="flex-1"
          >
            <Button variant="primary" size="lg" className="w-full">
              Track Application Status
            </Button>
          </Link>
          <Link href="/login" className="flex-1">
            <Button variant="secondary" size="lg" className="w-full">
              Go to Sign In
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
