/**
 * Currency and amount formatting utilities for EYEOPSY.
 * All monetary amounts in EYEOPSY are stored as integer paise.
 * Never do float calculations for money; only format for display here.
 */

export function formatPaiseToINR(
  paise: number | undefined | null,
  options?: {
    showDecimals?: boolean;
    includeSymbol?: boolean;
  }
): string {
  if (paise === undefined || paise === null || isNaN(paise)) {
    return options?.includeSymbol !== false ? "₹0" : "0";
  }

  const { showDecimals = false, includeSymbol = true } = options || {};
  const rupees = paise / 100;

  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);

  return includeSymbol ? `₹${formatted}` : formatted;
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
