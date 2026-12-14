import { object, string, number, date } from "yup";
import { validate } from "../shared/validation/validate";
import {
  UNIT_OF_MEASURE_OPTIONS,
  INTAKE_STATUS_OPTIONS,
  DEFAULT_INTAKE_STATUS,
  DEFAULT_UNIT_OF_MEASURE,
} from "./itemIntake.constants";

const UOM_VALUES = UNIT_OF_MEASURE_OPTIONS.map((opt) => opt.value);
const STATUS_VALUES = INTAKE_STATUS_OPTIONS.map((opt) => opt.value);

const normalizeNullableString = (value, originalValue) => {
  if (originalValue === undefined || originalValue === null) {
    return null;
  }
  const trimmed = String(originalValue).trim();
  return trimmed === "" ? null : trimmed;
};

const normalizeNullableNumber = (value, originalValue) => {
  if (originalValue === "" || originalValue === undefined || originalValue === null) {
    return null;
  }
  return value;
};

const createItemIntakeSchema = object({
  itemNumber: string().trim().required("Item number is required"),
  quantity: number()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null ? undefined : value
    )
    .typeError("Quantity must be a number")
    .integer("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .required("Quantity is required"),
  unitOfMeasure: string()
    .oneOf(UOM_VALUES, "Invalid unit of measure")
    .required("Unit of measure is required")
    .default(DEFAULT_UNIT_OF_MEASURE),
  status: string()
    .oneOf(STATUS_VALUES, "Invalid status")
    .required("Status is required")
    .default(DEFAULT_INTAKE_STATUS),
  lotNumber: string().transform(normalizeNullableString).nullable(),
  serialNumber: string().transform(normalizeNullableString).nullable(),
  expirationDate: date()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null ? null : value
    )
    .typeError("Invalid expiration date")
    .nullable(),
  description: string().transform(normalizeNullableString).nullable(),
  notes: string().transform(normalizeNullableString).nullable(),
  receivedBy: number()
    .transform(normalizeNullableNumber)
    .typeError("Received by must be a numeric ID")
    .integer("Received by must be an integer")
    .positive("Received by must be positive")
    .nullable(),
});

export const createItemIntakeValidate = (obj) => {
  return validate(createItemIntakeSchema, obj);
};

export const updateItemIntakeValidate = (obj) => {
  return validate(createItemIntakeSchema, obj);
};