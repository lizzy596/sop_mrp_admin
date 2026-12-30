import { array, object, string, number } from "yup";
import { validate } from "../shared/validation/validate";

const CREATE_ALLOCATION_TYPES = ["ISSUED", "CHECKED_OUT"];

const ALLOCATION_PAIR_MESSAGE =
  "Allocation quantity and allocation unit of measure must either both be provided or both be empty";

const toNullableNumber = (value, originalValue) => {
  if (
    originalValue === "" ||
    originalValue === null ||
    originalValue === undefined
  ) {
    return null;
  }
  return value;
};

const toNullableString = (value, originalValue) => {
  if (
    originalValue === "" ||
    originalValue === null ||
    originalValue === undefined
  ) {
    return null;
  }
  return typeof value === "string" ? value.trim() : value;
};

const toNullableUom = (value, originalValue) => {
  const normalized = toNullableString(value, originalValue);
  return normalized ? normalized.toUpperCase() : null;
};

const allocationPairTest = (schema) =>
  schema.test("allocation-pair", ALLOCATION_PAIR_MESSAGE, function () {
    const parent = this.parent || {};
    const qty = parent.allocationQuantity;
    const uom = parent.allocationUnitOfMeasure;
    const hasQty = qty !== null && qty !== undefined && qty !== "";
    const hasUom = uom !== null && uom !== undefined && uom !== "";
    return hasQty === hasUom;
  });

const createAllocationSchema = object({
  itemId: number()
    .transform(toNullableNumber)
    .integer()
    .positive("Item ID must be a positive integer")
    .required("Item ID is required"),
  intakeId: number()
    .transform(toNullableNumber)
    .integer()
    .positive()
    .nullable()
    .default(null),
  workOrderId: number()
    .transform(toNullableNumber)
    .integer()
    .positive()
    .nullable()
    .default(null),
  assignedToEmail: string()
    .trim()
    .email("Must be a valid email")
    .max(255)
    .required("Assigned user email is required"),
  issuedByEmail: string()
    .transform(toNullableString)
    .email("Must be a valid email")
    .max(255)
    .nullable()
    .default(null),
  allocationType: string()
    .oneOf(CREATE_ALLOCATION_TYPES)
    .required("Allocation type is required")
    .default("ISSUED"),
  consumableQuantity: number()
    .transform(toNullableNumber)
    .moreThan(0, "Consumable quantity must be greater than 0")
    .nullable()
    .default(null),
  consumableUnitOfMeasure: string()
    .transform(toNullableUom)
    .max(32)
    .nullable()
    .default(null),
  allocationQuantity: allocationPairTest(
    number()
      .transform(toNullableNumber)
      .moreThan(0, "Allocation quantity must be greater than 0")
      .nullable()
      .default(null)
  ),
  allocationUnitOfMeasure: allocationPairTest(
    string().transform(toNullableUom).max(32).nullable().default(null)
  ),
  lotNumbers: array().of(string().trim().required()).default([]),
  serialNumbers: array().of(string().trim().required()).default([]),
  notes: string()
    .transform(toNullableString)
    .max(2000)
    .nullable()
    .default(null),
}).test(
  "quantity-provided",
  "Provide a consumable or allocation quantity",
  (values) =>
    values?.consumableQuantity != null || values?.allocationQuantity != null
);

export const createAllocationValidate = (obj) => {
  return validate(createAllocationSchema, obj);
};
