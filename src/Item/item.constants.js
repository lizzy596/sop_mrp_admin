// item.constants.js
export const ITEM_TYPES = [
  { value: "BASE", label: "Base" },
  { value: "COMPONENT", label: "Component" },
  { value: "FINAL", label: "Final" },
  { value: "PACKAGING", label: "Packaging" },
  { value: "MRO", label: "MRO" },
  { value: "TOOL", label: "Tool" },
];

export const DEFAULT_ITEM_TYPE = "BASE";

export const CONSUMPTION_MODE_OPTIONS = [
  { value: "CONSUMABLE", label: "Consumable" },
  { value: "REUSABLE", label: "Reusable" },
];

export const DEFAULT_CONSUMPTION_MODE = "CONSUMABLE";

export const DEFAULT_IS_ALLOCATED = false;

export const TRACKED_BY_OPTIONS = [
  { value: "UNTRACKED", label: "Untracked" },
  { value: "LOT", label: "Lot" },
  { value: "SERIAL", label: "Serial" },
];

export const DEFAULT_TRACKED_BY = "UNTRACKED";

export const UNIT_OF_MEASURE_OPTIONS = [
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

export const DEFAULT_UNIT_OF_MEASURE = "EA";

export const DEFAULT_UNIT_OF_ALLOCATION = "EA";

export const DEFAULT_HAS_EXPIRY = false;

export const DEFAULT_SAFETY_STOCK = 0;

export const INTAKE_STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "Available" },
  { value: "QUARANTINED", label: "Quarantined" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CONSUMED", label: "Consumed" },
];

export const DEFAULT_INTAKE_STATUS = "AVAILABLE";