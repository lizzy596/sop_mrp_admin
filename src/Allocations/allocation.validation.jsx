import { object, string, number } from "yup";
import { validate } from "../shared/validation/validate";

const MOVEMENT_TYPES = ["ISSUED", "CHECKED_OUT", "RETURNED", "SCRAPPED"];
const CREATE_MOVEMENT_TYPES = ["ISSUED", "CHECKED_OUT"];
const ALLOCATION_STATUSES = ["OPEN", "CONSUMED", "RETURNED", "SCRAPPED"];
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
  movementType: string()
    .oneOf(CREATE_MOVEMENT_TYPES)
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
  accountingQuantity: number()
    .transform(toNullableNumber)
    .moreThan(0, "Accounting quantity must be greater than 0")
    .required("Accounting quantity is required"),
  accountingUnitOfMeasure: string()
    .transform(toNullableString)
    .oneOf(UNIT_OF_MEASURE_VALUES)
    .required("Accounting unit of measure is required"),
  status: string()
    .oneOf(["OPEN"])
    .required()
    .default("OPEN"),
  notes: string()
    .transform(toNullableString)
    .max(2000)
    .nullable()
    .default(null),
});

const updateAllocationSchema = object({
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
    .transform(toNullableString)
    .email("Must be a valid email")
    .max(255)
    .nullable()
    .default(null),
  movementType: string()
    .oneOf(MOVEMENT_TYPES)
    .required()
    .default("ISSUED"),
  consumableQuantity: number()
    .transform(toNullableNumber)
    .moreThan(0, "Consumable quantity must be greater than 0")
    .required("Consumable quantity is required"),
  consumableUnitOfMeasure: string()
    .oneOf(UNIT_OF_MEASURE_VALUES)
    .required()
    .default("EA"),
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
      .oneOf(UNIT_OF_MEASURE_VALUES)
      .nullable()
      .default(null)
  ),
  status: string()
    .oneOf(ALLOCATION_STATUSES)
    .required()
    .default("OPEN"),
  notes: string()
    .transform(toNullableString)
    .max(2000)
    .nullable()
    .default(null),
});

export const createAllocationValidate = (obj) => {
  return validate(createAllocationSchema, obj);
};

export const updateAllocationValidate = (obj) => {
  return validate(updateAllocationSchema, obj);
};