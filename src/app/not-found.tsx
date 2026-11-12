import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface rounded-2xl border border-border shadow-soft p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-surface-soft border border-icon-circle-border text-navy flex items-center justify-center mx-auto">
          <FileQuestion className="w-8 h-8 stroke-[1.75]" />
        </div>
        <div>
          <span className="text-xs font-bold text-orange tracking-widest uppercase">
            Error 404
          </span>
          <h1 className="text-3xl font-black text-navy tracking-tight mt-1">
            Page Not Found
          </h1>
          <p className="text-sm text-text-body mt-2 leading-relaxed">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-navy hover:bg-navy-light text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
