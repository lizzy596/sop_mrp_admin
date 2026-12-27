import { object, string, number, date, array } from "yup";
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

const itemIntakeSchema = object({
  itemNumber: string().trim().required("Item number is required"),
  receivedQuantity: number()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null ? undefined : value
    )
    .typeError("Received quantity must be a number")
    .positive("Received quantity must be greater than 0")
    .required("Received quantity is required"),
  receivedUnitOfMeasure: string()
    .oneOf(UOM_VALUES, "Invalid received unit of measure")
    .required("Received unit of measure is required")
    .default(DEFAULT_UNIT_OF_MEASURE),
  consumableQuantity: number()
    .transform(normalizeNullableNumber)
    .typeError("Consumable quantity must be a number")
    .positive("Consumable quantity must be greater than 0")
    .nullable(),
  consumableUnitOfMeasure: string()
    .transform(normalizeNullableString)
    .oneOf([...UOM_VALUES, null], "Invalid consumable unit of measure")
    .nullable(),
  accountingQuantity: number()
    .transform(normalizeNullableNumber)
    .typeError("Accounting quantity must be a number")
    .positive("Accounting quantity must be greater than 0")
    .nullable(),
  accountingUnitOfMeasure: string()
    .transform(normalizeNullableString)
    .oneOf([...UOM_VALUES, null], "Invalid accounting unit of measure")
    .nullable(),
  unitConversionId: number()
    .transform(normalizeNullableNumber)
    .typeError("Unit conversion must be selected")
    .integer("Unit conversion must be selected")
    .positive("Unit conversion must be selected")
    .nullable(),
  status: string()
    .oneOf(STATUS_VALUES, "Invalid status")
    .required("Status is required")
    .default(DEFAULT_INTAKE_STATUS),
  lotNumber: string().transform(normalizeNullableString).nullable(),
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
}).test(
  "accounting-pair",
  "Provide both accounting quantity and accounting unit of measure, or leave both blank",
  (values, ctx) => {
    if (!values) {
      return true;
    }
    const hasQty = values.accountingQuantity !== null && values.accountingQuantity !== undefined;
    const hasUom = Boolean(values.accountingUnitOfMeasure);
    if (hasQty === hasUom) {
      return true;
    }
    const message =
      "Provide both accounting quantity and accounting unit of measure, or leave both blank";
    return ctx.createError({
      path: hasQty ? "accountingUnitOfMeasure" : "accountingQuantity",
      message,
    });
  }
);

export const createItemIntakeValidate = (obj) => {
  return validate(
    itemIntakeSchema.shape({
      serialNumbers: array()
        .of(string().trim().required("Serial number is required"))
        .default([]),
    }),
    obj
  );
};

export const updateItemIntakeValidate = (obj) => {
  return validate(
    itemIntakeSchema.shape({
      serialNumber: string().transform(normalizeNullableString).nullable(),
    }),
    obj
  );
};
