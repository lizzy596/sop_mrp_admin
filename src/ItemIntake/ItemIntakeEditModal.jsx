import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import {
  createItemIntakeValidate,
  updateItemIntakeValidate,
} from "./itemIntake.validation";
import itemIntakeService from "./itemIntake.service";
import itemService from "../Item/item.service";
import authService from "../Auth/auth.service";
import {
  UNIT_OF_MEASURE_OPTIONS,
  DEFAULT_UNIT_OF_MEASURE,
  INTAKE_STATUS_OPTIONS,
  DEFAULT_INTAKE_STATUS,
} from "./itemIntake.constants";

const formatDateInput = (value) => {
  if (!value) {
    return "";
  }
  return String(value).slice(0, 10);
};

const extractItemsList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.results)) {
    return payload.results;
  }
  if (Array.isArray(payload?.content)) {
    return payload.content;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  return [];
};

const resolveItemRules = (item, fallbackData) => {
  const canonicalUnitOfMeasure =
    item?.unitOfMeasure ||
    fallbackData?.consumableUnitOfMeasure ||
    fallbackData?.listedUnitOfMeasure ||
    fallbackData?.unitOfMeasure ||
    DEFAULT_UNIT_OF_MEASURE;

  const canonicalAccountingUnit =
    item?.unitOfAccounting ||
    fallbackData?.accountingUnitOfMeasure ||
    "";

  if (!item) {
    return {
      canonicalUnitOfMeasure,
      canonicalAccountingUnit,
      defaultReceivedUnitOfMeasure:
        fallbackData?.receivedUnitOfMeasure || canonicalUnitOfMeasure,
      requiresExpiry: false,
      expiryDisabled: false,
      requiresLot: false,
      lotDisabled: false,
      requiresSerial: false,
      serialDisabled: false,
    };
  }

  const hasExpiryFlag =
    item?.hasExpiry ??
    item?.hasExpirationDate ??
    item?.requiresExpiry ??
    item?.trackExpiry ??
    false;
  const requiresExpiry = Boolean(hasExpiryFlag);

  const rawTrackedBy = String(
    item?.trackedBy ?? item?.trackingType ?? item?.trackBy ?? ""
  ).toUpperCase();

  let requiresLot = Boolean(item?.requiresLot ?? item?.trackLot ?? false);
  let requiresSerial = Boolean(item?.requiresSerial ?? item?.trackSerial ?? false);

  if (rawTrackedBy === "LOT") {
    requiresLot = true;
    requiresSerial = false;
  } else if (rawTrackedBy === "SERIAL") {
    requiresSerial = true;
    requiresLot = false;
  } else if (rawTrackedBy === "BOTH" || rawTrackedBy === "LOT_AND_SERIAL") {
    requiresLot = true;
    requiresSerial = true;
  } else if (rawTrackedBy === "NONE") {
    requiresLot = false;
    requiresSerial = false;
  }

  return {
    canonicalUnitOfMeasure,
    canonicalAccountingUnit,
    defaultReceivedUnitOfMeasure: canonicalUnitOfMeasure,
    requiresExpiry,
    expiryDisabled: !requiresExpiry,
    requiresLot,
    lotDisabled: !requiresLot,
    requiresSerial,
    serialDisabled: !requiresSerial,
  };
};

const ItemIntakeEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [itemOptions, setItemOptions] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemNumber, setItemNumber] = useState("");
  const [receivedQuantity, setReceivedQuantity] = useState("1");
  const [receivedUnitOfMeasure, setReceivedUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [consumableQuantity, setConsumableQuantity] = useState("1");
  const [consumableUnitOfMeasure, setConsumableUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [accountingQuantity, setAccountingQuantity] = useState("");
  const [accountingUnitOfMeasure, setAccountingUnitOfMeasure] = useState("");
  const [status, setStatus] = useState(DEFAULT_INTAKE_STATUS);
  const [lotNumber, setLotNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const selectedItem = useMemo(
    () => itemOptions.find((item) => item?.itemNumber === itemNumber) || null,
    [itemOptions, itemNumber]
  );

  const fieldRules = useMemo(
    () => resolveItemRules(selectedItem, data),
    [selectedItem, data]
  );

  const isSameUnitAsItem =
    receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure;

  const resetForm = useCallback(() => {
    setItemNumber("");
    setReceivedQuantity("1");
    setReceivedUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setConsumableQuantity("1");
    setConsumableUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setAccountingQuantity("");
    setAccountingUnitOfMeasure("");
    setStatus(DEFAULT_INTAKE_STATUS);
    setLotNumber("");
    setSerialNumber("");
    setExpirationDate("");
    setDescription("");
    setNotes("");
    setErrors({});
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    const loadItems = async () => {
      setIsLoadingItems(true);
      try {
        const res = await itemService.getAllItems({ page: 1, limit: 1000 });
        if (!active) {
          return;
        }
        const list = extractItemsList(res);
        setItemOptions(list);
      } catch (error) {
        console.error("Failed to load item numbers:", error);
        if (active) {
          setItemOptions([]);
        }
      } finally {
        if (active) {
          setIsLoadingItems(false);
        }
      }
    };

    loadItems();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (data) {
      const initialReceivedQty =
        data?.receivedQuantity !== undefined && data?.receivedQuantity !== null
          ? String(data.receivedQuantity)
          : data?.quantity !== undefined && data?.quantity !== null
            ? String(data.quantity)
            : "1";
      const initialReceivedUom =
        data?.receivedUnitOfMeasure ||
        data?.unitOfMeasure ||
        DEFAULT_UNIT_OF_MEASURE;
      const initialConsumableQty =
        data?.consumableQuantity !== undefined && data?.consumableQuantity !== null
          ? String(data.consumableQuantity)
          : data?.listedQuantity !== undefined && data?.listedQuantity !== null
            ? String(data.listedQuantity)
            : initialReceivedQty;
      const initialConsumableUom =
        data?.consumableUnitOfMeasure ||
        data?.listedUnitOfMeasure ||
        data?.unitOfMeasure ||
        DEFAULT_UNIT_OF_MEASURE;
      const initialAccountingQty =
        data?.accountingQuantity !== undefined && data?.accountingQuantity !== null
          ? String(data.accountingQuantity)
          : "";
      const initialAccountingUom = data?.accountingUnitOfMeasure || "";

      setItemNumber(data?.itemNumber || "");
      setReceivedQuantity(initialReceivedQty);
      setReceivedUnitOfMeasure(initialReceivedUom);
      setConsumableQuantity(initialConsumableQty);
      setConsumableUnitOfMeasure(initialConsumableUom);
      setAccountingQuantity(initialAccountingQty);
      setAccountingUnitOfMeasure(initialAccountingUom);
      setStatus(data?.status || DEFAULT_INTAKE_STATUS);
      setLotNumber(data?.lotNumber || "");
      setSerialNumber(data?.serialNumber || "");
      setExpirationDate(formatDateInput(data?.expirationDate));
      setDescription(data?.description || "");
      setNotes(data?.notes || "");
    } else {
      resetForm();
    }
    setErrors({});
  }, [data, isOpen, resetForm]);

  useEffect(() => {
    setConsumableUnitOfMeasure(fieldRules.canonicalUnitOfMeasure);

    if (!selectedItem) {
      return;
    }

    if (!data?.id) {
      setReceivedUnitOfMeasure(fieldRules.defaultReceivedUnitOfMeasure);
      if (fieldRules.canonicalAccountingUnit) {
        setAccountingUnitOfMeasure(fieldRules.canonicalAccountingUnit);
      }
    }

    if (fieldRules.expiryDisabled) {
      setExpirationDate("");
    }
    if (fieldRules.lotDisabled) {
      setLotNumber("");
    }
    if (fieldRules.serialDisabled) {
      setSerialNumber("");
    }
  }, [selectedItem, fieldRules, data?.id]);

  useEffect(() => {
    if (receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure) {
      setConsumableQuantity(receivedQuantity);
    }
  }, [receivedQuantity, receivedUnitOfMeasure, fieldRules.canonicalUnitOfMeasure]);

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSave = useCallback(async () => {
    const fieldErrors = {};

    if (!itemNumber) {
      fieldErrors.itemNumber = "Item number is required";
    }
    if (
      !isSameUnitAsItem &&
      (consumableQuantity === "" ||
        consumableQuantity === null ||
        Number.isNaN(Number(consumableQuantity)) ||
        Number(consumableQuantity) <= 0)
    ) {
      fieldErrors.consumableQuantity = `Consumable quantity (${fieldRules.canonicalUnitOfMeasure}) is required when received unit differs from item unit`;
    }

    const hasAccountingQty = accountingQuantity !== "" && accountingQuantity !== null;
    const hasAccountingUom = Boolean(accountingUnitOfMeasure);
    if (hasAccountingQty !== hasAccountingUom) {
      const msg = "Provide both accounting quantity and accounting UOM, or leave both blank";
      fieldErrors.accountingQuantity = msg;
      fieldErrors.accountingUnitOfMeasure = msg;
    } else if (
      hasAccountingQty &&
      (Number.isNaN(Number(accountingQuantity)) || Number(accountingQuantity) <= 0)
    ) {
      fieldErrors.accountingQuantity = "Accounting quantity must be greater than 0";
    }

    if (fieldRules.requiresExpiry && !expirationDate) {
      fieldErrors.expirationDate = "Expiration date is required for this item";
    }
    if (fieldRules.requiresLot && !lotNumber.trim()) {
      fieldErrors.lotNumber = "Lot number is required for this item";
    }
    if (fieldRules.requiresSerial && !serialNumber.trim()) {
      fieldErrors.serialNumber = "Serial number is required for this item";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return setErrors(fieldErrors);
    }

    const currentUserId = authService.userValue?.id ?? null;
    const resolvedReceivedBy =
      currentUserId !== null && currentUserId !== undefined
        ? Number(currentUserId)
        : data?.receivedBy !== undefined && data?.receivedBy !== null
          ? Number(data.receivedBy)
          : null;

    const effectiveConsumableQuantity = isSameUnitAsItem
      ? receivedQuantity === ""
        ? ""
        : Number(receivedQuantity)
      : consumableQuantity === ""
        ? null
        : Number(consumableQuantity);

    const effectiveAccountingQuantity =
      hasAccountingQty && hasAccountingUom ? Number(accountingQuantity) : null;
    const effectiveAccountingUnit =
      hasAccountingQty && hasAccountingUom ? accountingUnitOfMeasure : null;

    const effectiveLotNumber = fieldRules.lotDisabled ? null : lotNumber.trim() || null;
    const effectiveSerialNumber = fieldRules.serialDisabled
      ? null
      : serialNumber.trim() || null;
    const effectiveExpirationDate = fieldRules.expiryDisabled
      ? null
      : expirationDate || null;

    const payload = {
      itemNumber,
      receivedQuantity: receivedQuantity === "" ? "" : Number(receivedQuantity),
      receivedUnitOfMeasure,
      consumableQuantity: effectiveConsumableQuantity,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      accountingQuantity: effectiveAccountingQuantity,
      accountingUnitOfMeasure: effectiveAccountingUnit,
      status,
      lotNumber: effectiveLotNumber,
      serialNumber: effectiveSerialNumber,
      expirationDate: effectiveExpirationDate,
      description: description.trim() || null,
      notes: notes.trim() || null,
      receivedBy: resolvedReceivedBy,
    };

    const validateFn = data?.id ? updateItemIntakeValidate : createItemIntakeValidate;
    const [value, err] = await validateFn(payload);
    if (err) {
      return setErrors({ [err.path]: err?.message || "Invalid field value" });
    }

    const formattedPayload = {
      ...value,
      receivedUnitOfMeasure,
      consumableQuantity:
        value.consumableQuantity !== null && value.consumableQuantity !== undefined
          ? value.consumableQuantity
          : isSameUnitAsItem
            ? value.receivedQuantity
            : null,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      accountingQuantity: effectiveAccountingQuantity,
      accountingUnitOfMeasure: effectiveAccountingUnit,
      lotNumber: effectiveLotNumber,
      serialNumber: effectiveSerialNumber,
      expirationDate: value.expirationDate
        ? new Date(value.expirationDate).toISOString().slice(0, 10)
        : null,
    };

    try {
      const res = data?.id
        ? await itemIntakeService.updateItemIntake(data.id, formattedPayload)
        : await itemIntakeService.createItemIntake(formattedPayload);

      if (res?.isError) {
        return setErrors({
          itemNumber: res?.data?.message || "Failed to save item intake",
        });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      console.error("Failed to save item intake:", error);
      setErrors({ itemNumber: error?.message || "Unexpected error occurred" });
    }
  }, [
    itemNumber,
    receivedQuantity,
    receivedUnitOfMeasure,
    consumableQuantity,
    accountingQuantity,
    accountingUnitOfMeasure,
    isSameUnitAsItem,
    fieldRules,
    status,
    lotNumber,
    serialNumber,
    expirationDate,
    description,
    notes,
    data,
    handleSubmit,
    closeModal,
  ]);

  const hasCurrentItemInOptions =
    !itemNumber || itemOptions.some((item) => item?.itemNumber === itemNumber);

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title} {data?.id ? `#${data.id}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={closeModal}
            ></button>
          </div>
          <div className="modal-body">
            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="intakeItemNumberId" className="form-label">
                  Item Number <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeItemNumberId"
                  className={`form-select ${errors?.itemNumber ? "is-invalid" : ""}`}
                  value={itemNumber}
                  disabled={isLoadingItems}
                  onChange={(e) => {
                    setItemNumber(e.target.value);
                    setErrors({});
                  }}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select item number"}
                  </option>
                  {!hasCurrentItemInOptions && (
                    <option value={itemNumber}>{itemNumber}</option>
                  )}
                  {itemOptions.map((item) => (
                    <option
                      key={item?.id ?? item?.itemNumber}
                      value={item?.itemNumber}
                    >
                      {item?.itemNumber}
                      {item?.description ? ` - ${item.description}` : ""}
                    </option>
                  ))}
                </select>
                {errors?.itemNumber && (
                  <div className="invalid-feedback">{errors.itemNumber}</div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="intakeStatusId" className="form-label">
                  Status <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeStatusId"
                  className={`form-select ${errors?.status ? "is-invalid" : ""}`}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setErrors({});
                  }}
                >
                  {INTAKE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.status && (
                  <div className="invalid-feedback">{errors.status}</div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeReceivedQuantityId"}
                  type={"number"}
                  step={"any"}
                  label={"Received Quantity"}
                  placeholder={"Enter received quantity"}
                  errors={errors?.receivedQuantity}
                  required={true}
                  value={receivedQuantity}
                  setValue={setReceivedQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="intakeReceivedUnitOfMeasureId"
                  className="form-label"
                >
                  Received Unit of Measure <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeReceivedUnitOfMeasureId"
                  className={`form-select ${
                    errors?.receivedUnitOfMeasure ? "is-invalid" : ""
                  }`}
                  value={receivedUnitOfMeasure}
                  onChange={(e) => {
                    setReceivedUnitOfMeasure(e.target.value);
                    setErrors({});
                  }}
                >
                  {UNIT_OF_MEASURE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.receivedUnitOfMeasure && (
                  <div className="invalid-feedback">
                    {errors.receivedUnitOfMeasure}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeConsumableQuantityId"}
                  type={"number"}
                  step={"any"}
                  label={
                    isSameUnitAsItem
                      ? "Consumable Quantity (Auto-matched)"
                      : "Consumable Quantity *"
                  }
                  placeholder={"Enter consumable quantity"}
                  errors={errors?.consumableQuantity}
                  required={!isSameUnitAsItem}
                  disabled={isSameUnitAsItem}
                  value={consumableQuantity}
                  setValue={setConsumableQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="intakeConsumableUnitOfMeasureId"
                  className="form-label"
                >
                  Consumable Unit of Measure
                </label>
                <input
                  id="intakeConsumableUnitOfMeasureId"
                  type="text"
                  readOnly
                  disabled
                  className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                    errors?.consumableUnitOfMeasure ? "is-invalid" : ""
                  }`}
                  value={consumableUnitOfMeasure}
                />
                {errors?.consumableUnitOfMeasure && (
                  <div className="invalid-feedback">
                    {errors.consumableUnitOfMeasure}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeAccountingQuantityId"}
                  type={"number"}
                  step={"any"}
                  label={"Accounting Quantity"}
                  placeholder={"Optional accounting quantity"}
                  errors={errors?.accountingQuantity}
                  value={accountingQuantity}
                  setValue={setAccountingQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="intakeAccountingUnitOfMeasureId"
                  className="form-label"
                >
                  Accounting Unit of Measure
                </label>
                <select
                  id="intakeAccountingUnitOfMeasureId"
                  className={`form-select ${
                    errors?.accountingUnitOfMeasure ? "is-invalid" : ""
                  }`}
                  value={accountingUnitOfMeasure}
                  onChange={(e) => {
                    setAccountingUnitOfMeasure(e.target.value);
                    setErrors({});
                  }}
                >
                  <option value="">None (optional)</option>
                  {UNIT_OF_MEASURE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.accountingUnitOfMeasure && (
                  <div className="invalid-feedback">
                    {errors.accountingUnitOfMeasure}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeLotNumberId"}
                  label={
                    fieldRules.requiresLot ? "Lot Number *" : "Lot Number"
                  }
                  placeholder={
                    fieldRules.lotDisabled
                      ? "Not tracked for this item"
                      : "Enter lot number"
                  }
                  errors={errors?.lotNumber}
                  required={fieldRules.requiresLot}
                  disabled={fieldRules.lotDisabled}
                  value={lotNumber}
                  setValue={setLotNumber}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeSerialNumberId"}
                  label={
                    fieldRules.requiresSerial
                      ? "Serial Number *"
                      : "Serial Number"
                  }
                  placeholder={
                    fieldRules.serialDisabled
                      ? "Not tracked for this item"
                      : "Enter serial number"
                  }
                  errors={errors?.serialNumber}
                  required={fieldRules.requiresSerial}
                  disabled={fieldRules.serialDisabled}
                  value={serialNumber}
                  setValue={setSerialNumber}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="intakeExpirationDateId" className="form-label">
                  Expiration Date{" "}
                  {fieldRules.requiresExpiry && (
                    <span className="text-danger">*</span>
                  )}
                </label>
                <input
                  id="intakeExpirationDateId"
                  type="date"
                  disabled={fieldRules.expiryDisabled}
                  required={fieldRules.requiresExpiry}
                  className={`form-control ${
                    fieldRules.expiryDisabled ? "bg-light" : ""
                  } ${errors?.expirationDate ? "is-invalid" : ""}`}
                  value={expirationDate}
                  onChange={(e) => {
                    setExpirationDate(e.target.value);
                    setErrors({});
                  }}
                />
                {errors?.expirationDate && (
                  <div className="invalid-feedback">{errors.expirationDate}</div>
                )}
              </div>

              <div className="col-md-12">
                <TextInput
                  id={"intakeDescriptionId"}
                  label={"Description"}
                  placeholder={"Optional description"}
                  errors={errors?.description}
                  value={description}
                  setValue={setDescription}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-12">
                <label htmlFor="intakeNotesId" className="form-label">
                  Notes
                </label>
                <textarea
                  id="intakeNotesId"
                  rows="2"
                  className={`form-control ${errors?.notes ? "is-invalid" : ""}`}
                  placeholder={"Optional notes"}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setErrors({});
                  }}
                />
                {errors?.notes && (
                  <div className="invalid-feedback">{errors.notes}</div>
                )}
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={closeModal}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemIntakeEditModal;