import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function MerchantNotFound() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-soft p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-surface-soft border border-icon-circle-border text-navy flex items-center justify-center mx-auto">
          <FileQuestion className="w-8 h-8 stroke-[1.75]" />
        </div>
        <div>
          <span className="text-xs font-bold text-orange tracking-widest uppercase">
            Error 404
          </span>
          <h2 className="text-2xl font-black text-navy tracking-tight mt-1">
            Record Not Found
          </h2>
          <p className="text-sm text-text-body mt-2 leading-relaxed">
            The requested order, invoice, or quotation could not be located in your account.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/merchant"
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-navy hover:bg-navy-light text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
