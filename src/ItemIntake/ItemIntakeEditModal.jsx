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
    fallbackData?.listedUnitOfMeasure ||
    fallbackData?.unitOfMeasure ||
    DEFAULT_UNIT_OF_MEASURE;

  if (!item) {
    return {
      canonicalUnitOfMeasure,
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
  const [listedQuantity, setListedQuantity] = useState("1");
  const [listedUnitOfMeasure, setListedUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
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
    setListedQuantity("1");
    setListedUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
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
        console.log('get all items', res)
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
      const initialListedQty =
        data?.listedQuantity !== undefined && data?.listedQuantity !== null
          ? String(data.listedQuantity)
          : initialReceivedQty;
      const initialListedUom =
        data?.listedUnitOfMeasure ||
        data?.unitOfMeasure ||
        DEFAULT_UNIT_OF_MEASURE;

      setItemNumber(data?.itemNumber || "");
      setReceivedQuantity(initialReceivedQty);
      setReceivedUnitOfMeasure(initialReceivedUom);
      setListedQuantity(initialListedQty);
      setListedUnitOfMeasure(initialListedUom);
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
    setListedUnitOfMeasure(fieldRules.canonicalUnitOfMeasure);

    if (!selectedItem) {
      return;
    }

    if (!data?.id) {
      setReceivedUnitOfMeasure(fieldRules.defaultReceivedUnitOfMeasure);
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
      setListedQuantity(receivedQuantity);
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
      (listedQuantity === "" ||
        listedQuantity === null ||
        Number.isNaN(Number(listedQuantity)) ||
        Number(listedQuantity) <= 0)
    ) {
      fieldErrors.listedQuantity = `Listed quantity (${fieldRules.canonicalUnitOfMeasure}) is required when received unit differs from item unit`;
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

    const effectiveListedQuantity = isSameUnitAsItem
      ? receivedQuantity === ""
        ? ""
        : Number(receivedQuantity)
      : listedQuantity === ""
        ? null
        : Number(listedQuantity);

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
      listedQuantity: effectiveListedQuantity,
      listedUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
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
      listedQuantity:
        value.listedQuantity !== null && value.listedQuantity !== undefined
          ? value.listedQuantity
          : isSameUnitAsItem
            ? value.receivedQuantity
            : null,
      listedUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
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
    listedQuantity,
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
                  id={"intakeListedQuantityId"}
                  type={"number"}
                  step={"any"}
                  label={
                    isSameUnitAsItem
                      ? "Listed Quantity (Auto-matched)"
                      : "Listed Quantity *"
                  }
                  placeholder={"Enter listed quantity"}
                  errors={errors?.listedQuantity}
                  required={!isSameUnitAsItem}
                  disabled={isSameUnitAsItem}
                  value={listedQuantity}
                  setValue={setListedQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="intakeListedUnitOfMeasureId"
                  className="form-label"
                >
                  Listed Unit of Measure
                </label>
                <input
                  id="intakeListedUnitOfMeasureId"
                  type="text"
                  readOnly
                  disabled
                  className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                    errors?.listedUnitOfMeasure ? "is-invalid" : ""
                  }`}
                  value={listedUnitOfMeasure}
                />
                {errors?.listedUnitOfMeasure && (
                  <div className="invalid-feedback">
                    {errors.listedUnitOfMeasure}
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