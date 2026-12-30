import { object, string, number, boolean } from "yup";
import { validate } from "../shared/validation/validate";
import {
  ITEM_TYPES,
  CONSUMPTION_MODE_OPTIONS,
  TRACKED_BY_OPTIONS,
  DEFAULT_ITEM_TYPE,
  DEFAULT_CONSUMPTION_MODE,
  DEFAULT_IS_ALLOCATED,
  DEFAULT_TRACKED_BY,
  DEFAULT_UNIT_OF_MEASURE,
  DEFAULT_SAFETY_STOCK,
} from "./item.constants";

const ITEM_TYPE_VALUES = ITEM_TYPES.map((option) => option.value);
const CONSUMPTION_MODE_VALUES = CONSUMPTION_MODE_OPTIONS.map(
  (option) => option.value
);
const TRACKED_BY_VALUES = TRACKED_BY_OPTIONS.map((option) => option.value);

const normalizeUom = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim().toUpperCase();
  return trimmed === "" ? null : trimmed;
};

const createItemSchema = object({
  itemNumber: string().trim().required("Item number is required"),
  itemType: string()
    .oneOf(ITEM_TYPE_VALUES)
    .required("Item type is required")
    .default(DEFAULT_ITEM_TYPE),
  consumptionMode: string()
    .oneOf(CONSUMPTION_MODE_VALUES)
    .required("Consumption mode is required")
    .default(DEFAULT_CONSUMPTION_MODE),
  isAllocated: boolean()
    .required("Please select Yes or No for Allocated")
    .default(DEFAULT_IS_ALLOCATED)
    .test(
      "reusable-requires-allocated",
      "Reusable items must have Allocated set to Yes",
      function (value) {
        if (this.parent?.consumptionMode === "REUSABLE") {
          return value === true;
        }
        return true;
      }
    ),
  trackedBy: string()
    .oneOf(TRACKED_BY_VALUES)
    .required("Tracked by is required")
    .default(DEFAULT_TRACKED_BY),
  hasExpiry: boolean()
    .nullable()
    .required("Please select Yes or No"),
  safetyStock: number()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null ? undefined : value
    )
    .typeError("Safety stock must be a valid number")
    .min(0, "Safety stock must be 0 or greater")
    .required("Safety stock is required")
    .default(DEFAULT_SAFETY_STOCK),
  unitOfMeasure: string()
    .transform((value) => normalizeUom(value) ?? "")
    .required("Unit of Measure is required")
    .default(DEFAULT_UNIT_OF_MEASURE),
  unitOfAllocation: string()
    .transform((value) => normalizeUom(value))
    .nullable()
    .optional()
    .test(
      "distinct-allocation-uom",
      "Unit of Allocation must be different from Unit of Measure",
      function (value) {
        if (!value) return true;
        const uom = normalizeUom(this.parent?.unitOfMeasure);
        return value !== uom;
      }
    ),
  description: string().nullable(),
});

export const createItemValidate = (obj) => {
  return validate(createItemSchema, obj);
};