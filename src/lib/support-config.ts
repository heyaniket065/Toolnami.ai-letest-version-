export const DEVELOPER_UPI_ID = "8669178898@ybl";
export const DEVELOPER_PAYEE_NAME = "ANIKET VINAYAK BHALERAO";
export const DEVELOPER_DISPLAY_NAME = "Aniket Bhalerao";
export const ORIGINAL_QR_PATH = "/assets/aistudio/IMG_20261221_105242_8fe293eb.jpg";

export const DONATION_TIERS = [
  { amount: 0, label: "Any", emoji: "💙", note: "Custom amount" },
  { amount: 29, label: "₹29", emoji: "☕", note: "Chai treat" },
  { amount: 99, label: "₹99", emoji: "🚀", note: "Fuel a feature" },
  { amount: 299, label: "₹299", emoji: "⚡", note: "Server boost" },
  { amount: 599, label: "₹599", emoji: "👑", note: "Patron hero" },
] as const;

export function buildUpiUrl(amount?: number, note = "Support ToolNami"): string {
  const params = new URLSearchParams({
    pa: DEVELOPER_UPI_ID,
    pn: DEVELOPER_PAYEE_NAME,
    cu: "INR",
    tn: note,
  });
  if (amount && amount > 0) {
    params.set("am", amount.toFixed(2));
  }
  return `upi://pay?${params.toString()}`;
}

export function openSupportDialog() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("toolnami:open-support"));
  }
}
