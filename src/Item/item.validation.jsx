import { object, string, number, boolean } from "yup";
import { validate } from "../shared/validation/validate";

const ITEM_TYPES = ["BASE", "COMPONENT", "FINAL", "PACKAGING", "MRO"];
const CONSUMPTION_MODE_VALUES = ["WORK_ORDER_DEDUCTED", "ALLOCATION_ONLY"];
const TRACKED_BY_VALUES = ["UNTRACKED", "LOT", "SERIAL"];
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

const createItemSchema = object({
  itemNumber: string().trim().required(),
  itemType: string().oneOf(ITEM_TYPES).required().default("BASE"),
  consumptionMode: string()
    .oneOf(CONSUMPTION_MODE_VALUES)
    .required()
    .default("WORK_ORDER_DEDUCTED"),
  trackedBy: string().oneOf(TRACKED_BY_VALUES).required().default("UNTRACKED"),
  hasExpiry: boolean()
    .nullable()
    .required("Please select Yes or No"),
  safetyStock: number()
    .transform((value, originalValue) => (originalValue === "" ? undefined : value))
    .integer()
    .min(1)
    .required()
    .default(5),
  unitOfMeasure: string().oneOf(UNIT_OF_MEASURE_VALUES).required().default("EA"),
  unitOfAccounting: string().oneOf(UNIT_OF_MEASURE_VALUES).required().default("EA"),
  description: string().nullable(),
});

export const createItemValidate = (obj) => {
  return validate(createItemSchema, obj);
};