import React from "react";

export interface MoneyProps {
  paise: number;
  showDecimals?: boolean;
  className?: string;
}

export function formatINR(paise: number, showDecimals: boolean = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

export function Money({
  paise,
  showDecimals = false,
  className = "",
}: MoneyProps) {
  const formatted = formatINR(paise, showDecimals);

  return (
    <span className={`font-bold tabular-nums ${className}`}>
      {formatted}
    </span>
  );
}
