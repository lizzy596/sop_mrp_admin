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

const createVarianceCodeSchema = object({
  code: string()
    .transform((value) => normalizeCode(value))
    .required("Variance reason code is required")
    .max(64, "Variance reason code must not exceed 64 characters"),
  name: string()
    .trim()
    .required("Variance reason name is required")
    .max(128, "Variance reason name must not exceed 128 characters"),
  description: string()
    .transform((value) => normalizeOptional(value))
    .nullable()
    .optional()
    .max(255, "Variance reason description must not exceed 255 characters"),
});

const updateVarianceCodeSchema = object({
  name: string()
    .trim()
    .required("Variance reason name is required")
    .max(128, "Variance reason name must not exceed 128 characters"),
  description: string()
    .transform((value) => normalizeOptional(value))
    .nullable()
    .optional()
    .max(255, "Variance reason description must not exceed 255 characters"),
});

export const createVarianceCodeValidate = (obj) => {
  return validate(createVarianceCodeSchema, obj);
};

export const updateVarianceCodeValidate = (obj) => {
  return validate(updateVarianceCodeSchema, obj);
};
