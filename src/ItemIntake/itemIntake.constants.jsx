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

export const INTAKE_STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "Available" },
  { value: "QUARANTINED", label: "Quarantined" },
  { value: "EXPIRED", label: "Expired" },
  { value: "CONSUMED", label: "Consumed" },
];

export const DEFAULT_INTAKE_STATUS = "AVAILABLE";

export const INTAKE_SOURCE_TYPE_OPTIONS = [
  { value: "PURCHASE_ORDER", label: "Purchase Order" },
  { value: "WORK_ORDER", label: "Work Order" },
  { value: "MANUAL", label: "Manual" },
  { value: "RETURN", label: "Return" },
  { value: "ADJUSTMENT", label: "Adjustment" },
];

export const INTAKE_ROLES_CAN_EDIT = ["admin", "systemAdmin", "support"];
export const INTAKE_ROLES_CAN_DELETE = ["admin", "systemAdmin"];