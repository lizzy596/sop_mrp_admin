import { array, object, string, number } from "yup";
import { validate } from "../shared/validation/validate";

const ALLOCATION_TYPES = ["ISSUED", "CHECKED_OUT"];
const UNIT_OF_MEASURE_VALUES = [
  "EA",
  "PCS",
  "SET",
  "BOX",
  "CASE",
  "PACK",
  "ROLL",
  "TUBE",
  "KG",
  "G",
  "LB",
  "OZ",
  "L",
  "ML",
  "M",
  "CM",
  "FT",
  "IN",
];

const ACCOUNTING_PAIR_MESSAGE =
  "Accounting quantity and accounting unit of measure must either both be provided or both be empty";

const toNullableNumber = (value, originalValue) => {
  if (originalValue === "" || originalValue === null || originalValue === undefined) {
    return null;
  }
  return value;
};

const toNullableString = (value, originalValue) => {
  if (originalValue === "" || originalValue === null || originalValue === undefined) {
    return null;
  }
  return typeof value === "string" ? value.trim() : value;
};

const accountingPairTest = (schema) =>
  schema.test(
    "accounting-pair",
    ACCOUNTING_PAIR_MESSAGE,
    function () {
      const parent = this.parent || {};
      const qty = parent.accountingQuantity;
      const uom = parent.accountingUnitOfMeasure;
      const hasQty = qty !== null && qty !== undefined && qty !== "";
      const hasUom = uom !== null && uom !== undefined && uom !== "";
      return hasQty === hasUom;
    }
  );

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
    .oneOf(ALLOCATION_TYPES)
    .required()
    .default("ISSUED"),
  consumableQuantity: number()
    .transform(toNullableNumber)
    .moreThan(0, "Consumable quantity must be greater than 0")
    .nullable()
    .default(null),
  consumableUnitOfMeasure: string()
    .transform(toNullableString)
    .oneOf([...UNIT_OF_MEASURE_VALUES, null])
    .nullable()
    .default(null),
  accountingQuantity: accountingPairTest(
    number()
      .transform(toNullableNumber)
      .moreThan(0, "Accounting quantity must be greater than 0")
      .nullable()
      .default(null)
  ),
  accountingUnitOfMeasure: accountingPairTest(
    string()
      .transform(toNullableString)
      .oneOf([...UNIT_OF_MEASURE_VALUES, null])
      .nullable()
      .default(null)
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
  "Provide a consumable or accounting quantity",
  (values) =>
    values?.consumableQuantity != null || values?.accountingQuantity != null
);

export const createAllocationValidate = (obj) => {
  return validate(createAllocationSchema, obj);
};