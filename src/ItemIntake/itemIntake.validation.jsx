import { object, string, number, date, array } from "yup";
import { validate } from "../shared/validation/validate";
import {
  INTAKE_STATUS_OPTIONS,
  INTAKE_SOURCE_TYPE_OPTIONS,
  DEFAULT_INTAKE_STATUS,
  DEFAULT_UNIT_OF_MEASURE,
} from "./itemIntake.constants";

const STATUS_VALUES = INTAKE_STATUS_OPTIONS.map((opt) => opt.value);
const SOURCE_TYPE_VALUES = INTAKE_SOURCE_TYPE_OPTIONS.map((opt) => opt.value);

const normalizeNullableString = (value, originalValue) => {
  if (originalValue === undefined || originalValue === null) {
    return null;
  }
  const trimmed = String(originalValue).trim();
  return trimmed === "" ? null : trimmed;
};

const normalizeNullableUom = (value, originalValue) => {
  if (originalValue === undefined || originalValue === null) {
    return null;
  }
  const trimmed = String(originalValue).trim().toUpperCase();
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
    .transform((value, originalValue) => normalizeNullableUom(value, originalValue) ?? "")
    .required("Received unit of measure is required")
    .default(DEFAULT_UNIT_OF_MEASURE),
  initialConsumableQuantity: number()
    .transform(normalizeNullableNumber)
    .typeError("Initial consumable quantity must be a number")
    .positive("Initial consumable quantity must be greater than 0")
    .nullable(),
  consumableUnitOfMeasure: string()
    .transform(normalizeNullableUom)
    .nullable(),
  initialAllocationQuantity: number()
    .transform(normalizeNullableNumber)
    .typeError("Initial allocation quantity must be a number")
    .positive("Initial allocation quantity must be greater than 0")
    .nullable(),
  allocationUnitOfMeasure: string()
    .transform(normalizeNullableUom)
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
  sectionNumber: number()
    .transform(normalizeNullableNumber)
    .typeError("Section number must be a whole number")
    .integer("Section number must be a whole number")
    .min(1, "Section number must be greater than 0")
    .nullable(),
  expirationDate: date()
    .transform((value, originalValue) =>
      originalValue === "" || originalValue === null ? null : value
    )
    .typeError("Invalid expiration date")
    .nullable(),
  sourceType: string()
    .transform(normalizeNullableUom)
    .oneOf([...SOURCE_TYPE_VALUES, null], "Invalid source type")
    .nullable(),
  sourceId: number()
    .transform(normalizeNullableNumber)
    .typeError("Source ID must be a whole number")
    .integer("Source ID must be a whole number")
    .positive("Source ID must be greater than 0")
    .nullable(),
  description: string().transform(normalizeNullableString).nullable(),
  notes: string().transform(normalizeNullableString).nullable(),
  receivedBy: number()
    .transform(normalizeNullableNumber)
    .typeError("Received by must be a numeric ID")
    .integer("Received by must be an integer")
    .positive("Received by must be positive")
    .nullable(),
})
  .test(
    "allocation-pair",
    "Provide both initial allocation quantity and allocation unit of measure, or leave both blank",
    (values, ctx) => {
      if (!values) {
        return true;
      }
      const hasQty =
        values.initialAllocationQuantity !== null &&
        values.initialAllocationQuantity !== undefined;
      const hasUom = Boolean(values.allocationUnitOfMeasure);
      if (hasQty === hasUom) {
        return true;
      }
      const message =
        "Provide both initial allocation quantity and allocation unit of measure, or leave both blank";
      return ctx.createError({
        path: hasQty ? "allocationUnitOfMeasure" : "initialAllocationQuantity",
        message,
      });
    }
  )
  .test(
    "section-requires-lot",
    "Section number requires a lot number",
    (values, ctx) => {
      if (!values) {
        return true;
      }
      if (
        values.sectionNumber !== null &&
        values.sectionNumber !== undefined &&
        !values.lotNumber
      ) {
        return ctx.createError({
          path: "sectionNumber",
          message: "Section number requires a lot number",
        });
      }
      return true;
    }
  )
  .test(
    "source-id-requires-type",
    "Source type is required when source ID is provided",
    (values, ctx) => {
      if (!values) {
        return true;
      }
      if (
        values.sourceId !== null &&
        values.sourceId !== undefined &&
        !values.sourceType
      ) {
        return ctx.createError({
          path: "sourceType",
          message: "Source type is required when source ID is provided",
        });
      }
      return true;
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
    itemIntakeSchema
      .shape({
        serialNumber: string().transform(normalizeNullableString).nullable(),
        remainingConsumableQuantity: number()
          .transform(normalizeNullableNumber)
          .typeError("Remaining consumable quantity must be a number")
          .min(0, "Remaining consumable quantity must be 0 or greater")
          .nullable(),
        remainingAllocationQuantity: number()
          .transform(normalizeNullableNumber)
          .typeError("Remaining allocation quantity must be a number")
          .min(0, "Remaining allocation quantity must be 0 or greater")
          .nullable(),
      })
      .test(
        "remaining-allocation-le-initial",
        "Remaining allocation quantity cannot exceed initial allocation quantity",
        (values, ctx) => {
          if (!values) {
            return true;
          }
          const hasInitial =
            values.initialAllocationQuantity !== null &&
            values.initialAllocationQuantity !== undefined;
          const hasRemaining =
            values.remainingAllocationQuantity !== null &&
            values.remainingAllocationQuantity !== undefined;
          if (hasInitial && hasRemaining && values.remainingAllocationQuantity > values.initialAllocationQuantity) {
            return ctx.createError({
              path: "remainingAllocationQuantity",
              message:
                "Remaining allocation quantity cannot exceed initial allocation quantity",
            });
          }
          if (values.status === "CONSUMED" && hasRemaining && values.remainingAllocationQuantity !== 0) {
            return ctx.createError({
              path: "remainingAllocationQuantity",
              message:
                "Remaining allocation quantity must be 0 when status is CONSUMED",
            });
          }
          return true;
        }
      )
      .test(
        "remaining-consumable-status",
        "Remaining consumable quantity does not match status",
        (values, ctx) => {
          if (!values) {
            return true;
          }
          const remaining = values.remainingConsumableQuantity;
          if (remaining === null || remaining === undefined) {
            return true;
          }
          if (values.status === "CONSUMED" && remaining !== 0) {
            return ctx.createError({
              path: "remainingConsumableQuantity",
              message:
                "Remaining consumable quantity must be 0 when status is CONSUMED",
            });
          }
          if (values.status !== "CONSUMED" && remaining <= 0) {
            return ctx.createError({
              path: "remainingConsumableQuantity",
              message:
                "Remaining consumable quantity must be greater than 0 unless status is CONSUMED",
            });
          }
          return true;
        }
      ),
    obj
  );
};
