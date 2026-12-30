import { object, string } from "yup";
import { validate } from "../shared/validation/validate";

const normalizeCode = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).trim().toUpperCase();
};

const normalizeOptional = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
};

const createUomSchema = object({
  code: string()
    .transform((value) => normalizeCode(value))
    .required("Unit of measure code is required")
    .max(32, "Unit of measure code must not exceed 32 characters"),
  name: string()
    .trim()
    .required("Unit of measure name is required")
    .max(128, "Unit of measure name must not exceed 128 characters"),
  description: string()
    .transform((value) => normalizeOptional(value))
    .nullable()
    .optional()
    .max(255, "Unit of measure description must not exceed 255 characters"),
});

export const createUomValidate = (obj) => {
  return validate(createUomSchema, obj);
};
