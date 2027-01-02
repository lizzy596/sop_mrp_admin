export const PURCHASE_ORDER_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "SENT",
  "ACKNOWLEDGED",
  "PARTIALLY_RECEIVED",
  "FULLY_RECEIVED",
  "CANCELLED",
  "CLOSED",
];

export const PURCHASE_ORDER_STATUS_BADGE = {
  DRAFT: "bg-secondary",
  PENDING_APPROVAL: "bg-warning text-dark",
  APPROVED: "bg-primary",
  SENT: "bg-info text-dark",
  ACKNOWLEDGED: "bg-info text-dark",
  PARTIALLY_RECEIVED: "bg-warning text-dark",
  FULLY_RECEIVED: "bg-success",
  CANCELLED: "bg-danger",
  CLOSED: "bg-dark",
};

export const formatDate = (value) => {
  if (!value) return "—";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${month}-${day}-${year}`;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export const formatMoney = (amount, currencyCode = "USD", maxDecimals = 2) => {
  if (amount === null || amount === undefined || amount === "") return "—";
  const num = Number(amount);
  if (!Number.isFinite(num)) return String(amount);
  const formatted = num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: maxDecimals,
  });
  return currencyCode ? `${formatted} ${currencyCode}` : formatted;
};

export const formatLabel = (enumValue) =>
  enumValue ? String(enumValue).replaceAll("_", " ") : "—";
