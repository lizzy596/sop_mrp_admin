export const WAREHOUSE_STATUSES = ["ACTIVE", "INACTIVE", "CLOSED"];

export const WAREHOUSE_TYPES = [
  "MAIN",
  "MANUFACTURING",
  "DISTRIBUTION",
  "TRANSIT",
  "QUARANTINE",
];

export const WAREHOUSE_STATUS_BADGE = {
  ACTIVE: "bg-success",
  INACTIVE: "bg-warning text-dark",
  CLOSED: "bg-secondary",
};

export const WAREHOUSE_TYPE_BADGE = {
  MAIN: "bg-primary",
  MANUFACTURING: "bg-info text-dark",
  DISTRIBUTION: "bg-dark",
  TRANSIT: "bg-warning text-dark",
  QUARANTINE: "bg-danger",
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

export const formatWarehouseLocation = (warehouse) => {
  const parts = [
    warehouse?.city,
    warehouse?.stateProvince,
    warehouse?.countryCode,
  ]
    .map((part) => (part ? String(part).trim() : ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
};
