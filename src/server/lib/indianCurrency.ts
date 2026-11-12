const ONES: string[] = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS: string[] = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convertTwoDigits(num: number): string {
  if (num < 20) {
    return ONES[num];
  }
  const tensDigit = Math.floor(num / 10);
  const onesDigit = num % 10;
  return (TENS[tensDigit] + (onesDigit ? " " + ONES[onesDigit] : "")).trim();
}

function convertThreeDigits(num: number): string {
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;
  const parts: string[] = [];

  if (hundreds > 0) {
    parts.push(ONES[hundreds] + " Hundred");
  }
  if (remainder > 0) {
    parts.push(convertTwoDigits(remainder));
  }

  return parts.join(" ");
}

/**
 * Converts an integer number of rupees to words following the Indian numbering system
 * (Crore, Lakh, Thousand, Hundred).
 */
export function numberToWordsIndian(num: number): string {
  if (num === 0) return "Zero";
  if (num < 0) return "Minus " + numberToWordsIndian(Math.abs(num));

  let remaining = Math.floor(num);
  const parts: string[] = [];

  // Crores: 10,000,000+
  const crores = Math.floor(remaining / 10000000);
  if (crores > 0) {
    parts.push(numberToWordsIndian(crores) + " Crore");
    remaining %= 10000000;
  }

  // Lakhs: 100,000 to 9,999,999
  const lakhs = Math.floor(remaining / 100000);
  if (lakhs > 0) {
    parts.push(convertTwoDigits(lakhs) + " Lakh");
    remaining %= 100000;
  }

  // Thousands: 1,000 to 99,999
  const thousands = Math.floor(remaining / 1000);
  if (thousands > 0) {
    parts.push(convertTwoDigits(thousands) + " Thousand");
    remaining %= 1000;
  }

  // Hundreds and tens
  if (remaining > 0) {
    parts.push(convertThreeDigits(remaining));
  }

  return parts.filter(Boolean).join(" ").trim();
}

/**
 * Converts total paise (e.g. 12345675 -> Rs 1,23,456.75) to formal Indian currency words.
 * Example: "One Lakh Twenty Three Thousand Four Hundred Fifty Six Rupees and Seventy Five Paise Only"
 */
export function paiseToWords(paiseAmount: number): string {
  const totalPaise = Math.round(paiseAmount);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  if (rupees === 0 && paise === 0) {
    return "Zero Rupees Only";
  }

  const parts: string[] = [];

  if (rupees > 0) {
    const rupeesWords = numberToWordsIndian(rupees);
    parts.push(`${rupeesWords} ${rupees === 1 ? "Rupee" : "Rupees"}`);
  }

  if (paise > 0) {
    const paiseWords = convertTwoDigits(paise);
    parts.push(`${paiseWords} Paise`);
  }

  return parts.join(" and ") + " Only";
}

/**
 * Formats paise into Indian currency string: e.g. 12345600 -> "₹ 1,23,456.00"
 */
export function formatPaise(paiseAmount: number): string {
  const rupees = (paiseAmount / 100).toFixed(2);
  const [intPart, decPart] = rupees.split(".");

  // Format Indian integer grouping: last 3 digits, then groups of 2
  let result = "";
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const otherNumbers = intPart.slice(0, -3);
    result = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  } else {
    result = intPart;
  }

  return `₹ ${result}.${decPart}`;
}
