export const SUPPLIER_TYPES = [
  "MANUFACTURER",
  "DISTRIBUTOR",
  "CONTRACT_MANUFACTURER",
  "SERVICE_PROVIDER",
];

export const SUPPLIER_STATUSES = [
  "ACTIVE",
  "ON_HOLD",
  "INACTIVE",
  "BLACKLISTED",
];

export const SUPPLIER_APPROVAL_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
  "EXPIRED",
];

export const INCOTERMS = [
  "EXW",
  "FCA",
  "CPT",
  "CIP",
  "DAP",
  "DPU",
  "DDP",
  "FAS",
  "FOB",
  "CFR",
  "CIF",
];

export const ORDER_DAYS = [
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
  { value: 7, short: "Sun", label: "Sunday" },
];

export const SUPPLIER_ADDRESS_TYPES = [
  "HEADQUARTERS",
  "BILLING",
  "SHIPPING",
  "WAREHOUSE",
  "RETURNS",
];

export const SUPPLIER_CONTACT_TYPES = [
  "GENERAL",
  "SALES",
  "PURCHASING",
  "ACCOUNTS_PAYABLE",
  "QUALITY",
  "SHIPPING",
];

export const SUPPLIER_CERTIFICATION_STATUSES = [
  "PENDING_VERIFICATION",
  "VERIFIED",
  "REJECTED",
  "EXPIRED",
];

export const SUPPLIER_STATUS_BADGE = {
  ACTIVE: "bg-success",
  ON_HOLD: "bg-warning text-dark",
  INACTIVE: "bg-secondary",
  BLACKLISTED: "bg-danger",
};

export const SUPPLIER_APPROVAL_BADGE = {
  PENDING: "bg-warning text-dark",
  APPROVED: "bg-success",
  REJECTED: "bg-danger",
  SUSPENDED: "bg-secondary",
  EXPIRED: "bg-dark",
};

export const SUPPLIER_TYPE_BADGE = {
  MANUFACTURER: "bg-primary",
  DISTRIBUTOR: "bg-info text-dark",
  CONTRACT_MANUFACTURER: "bg-dark",
  SERVICE_PROVIDER: "bg-secondary",
};

export const CERTIFICATION_STATUS_BADGE = {
  PENDING_VERIFICATION: "bg-warning text-dark",
  VERIFIED: "bg-success",
  REJECTED: "bg-danger",
  EXPIRED: "bg-secondary",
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

export const formatOrderDays = (days) => {
  if (!Array.isArray(days) || days.length === 0) return "—";
  const dayMap = Object.fromEntries(ORDER_DAYS.map((d) => [d.value, d.short]));
  return [...days]
    .map(Number)
    .filter((d) => dayMap[d])
    .sort((a, b) => a - b)
    .map((d) => dayMap[d])
    .join(", ");
};

export const formatPrice = (amount, currencyCode = "USD") => {
  if (amount === null || amount === undefined || amount === "") return "—";
  const num = Number(amount);
  if (!Number.isFinite(num)) return String(amount);
  const formatted = num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
  return currencyCode ? `${formatted} ${currencyCode}` : formatted;
};

export const formatLabel = (enumValue) =>
  enumValue ? String(enumValue).replaceAll("_", " ") : "—";
