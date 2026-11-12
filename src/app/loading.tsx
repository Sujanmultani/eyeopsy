import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8 animate-pulse">
      <div className="max-w-md space-y-3">
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="h-10 w-3/4 rounded-xl" />
        <Skeleton className="h-4 w-full rounded-lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="p-6 rounded-2xl border border-border bg-surface space-y-4">
            <Skeleton className="w-14 h-14 rounded-full mx-auto" />
            <Skeleton className="h-5 w-1/2 mx-auto rounded" />
            <Skeleton className="h-3 w-4/5 mx-auto rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
