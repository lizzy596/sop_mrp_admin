import { object, string } from "yup";
import { validate } from "../../shared/validation/validate";

const normalizeCode = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).trim().toUpperCase();
};

const normalizeOptional = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
};

const createAdjustmentCodeSchema = object({
  code: string()
    .transform((value) => normalizeCode(value))
    .required("Adjustment reason code is required")
    .max(64, "Adjustment reason code must be at most 64 characters"),
  name: string()
    .trim()
    .required("Adjustment reason name is required")
    .max(128, "Adjustment reason name must be at most 128 characters"),
  description: string()
    .transform((value) => normalizeOptional(value))
    .nullable()
    .optional()
    .max(500, "Description must be at most 500 characters"),
});

export const createAdjustmentCodeValidate = (obj) => {
  return validate(createAdjustmentCodeSchema, obj);
};
