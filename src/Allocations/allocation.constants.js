// allocation.constants.js
export const MOVEMENT_TYPES = [
  { value: "ISSUE", label: "Issue" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "RETURN", label: "Return" },
  { value: "CONSUME", label: "Consume" },
  { value: "SCRAP", label: "Scrap" },
];

export const DEFAULT_MOVEMENT_TYPE = "ISSUE";

export const ALLOCATION_STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "CONSUMED", label: "Consumed" },
  { value: "RETURNED", label: "Returned" },
  { value: "SCRAPPED", label: "Scrapped" },
];

export const DEFAULT_ALLOCATION_STATUS = "OPEN";

export const ALLOCATION_UNIT_OF_MEASURE_OPTIONS = [
  { value: "EA", label: "Each (EA)" },
  { value: "PCS", label: "Pieces (PCS)" },
  { value: "SET", label: "Set (SET)" },
  { value: "BOX", label: "Box (BOX)" },
  { value: "CASE", label: "Case (CASE)" },
  { value: "PACK", label: "Pack (PACK)" },
  { value: "ROLL", label: "Roll (ROLL)" },
  { value: "TUBE", label: "Tube (TUBE)" },
  { value: "KG", label: "Kilograms (KG)" },
  { value: "G", label: "Grams (G)" },
  { value: "LB", label: "Pounds (LB)" },
  { value: "OZ", label: "Ounces (OZ)" },
  { value: "L", label: "Liters (L)" },
  { value: "ML", label: "Milliliters (ML)" },
  { value: "M", label: "Meters (M)" },
  { value: "CM", label: "Centimeters (CM)" },
  { value: "FT", label: "Feet (FT)" },
  { value: "IN", label: "Inches (IN)" },
];

export const DEFAULT_CONSUMABLE_UNIT_OF_MEASURE = "EA";

export const DEFAULT_ACCOUNTING_UNIT_OF_MEASURE = null;

export const ALLOWED_ALLOCATION_ROLES = ["admin", "systemAdmin", "support"];

export const ALLOCATION_DELETE_ROLES = ["systemAdmin", "admin"];