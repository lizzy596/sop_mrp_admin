export const ALLOCATION_TYPE_OPTIONS = [
  { value: "ISSUED", label: "Issued" },
  { value: "CHECKED_OUT", label: "Checked Out" },
  { value: "RETURNED", label: "Returned" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const ALLOCATION_CREATE_TYPE_OPTIONS = [
  { value: "ISSUED", label: "Issued (Consumable)" },
  { value: "CHECKED_OUT", label: "Checked Out (Reusable)" },
];

export const DEFAULT_ALLOCATION_TYPE = "ISSUED";

export const ALLOCATION_STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "CLOSED", label: "Closed" },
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

export const DEFAULT_ALLOCATION_UNIT_OF_MEASURE = null;

export const ALLOWED_ALLOCATION_ROLES = ["admin", "systemAdmin", "support"];

export const ALLOCATION_DELETE_ROLES = ["systemAdmin", "admin"];
