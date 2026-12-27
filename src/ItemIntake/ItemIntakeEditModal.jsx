import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import {
  createItemIntakeValidate,
  updateItemIntakeValidate,
} from "./itemIntake.validation";
import itemIntakeService from "./itemIntake.service";
import itemService from "../Item/item.service";
import itemUnitConversionService from "../ItemUnitConversion/itemUnitConversion.service";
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

  const canonicalAccountingUnit = item
    ? item?.unitOfAccounting &&
      item.unitOfAccounting !== canonicalUnitOfMeasure
      ? item.unitOfAccounting
      : ""
    : fallbackData?.accountingUnitOfMeasure || "";

  if (!item) {
    return {
      canonicalUnitOfMeasure,
      canonicalAccountingUnit,
      requiresAccountingQuantity: Boolean(canonicalAccountingUnit),
      defaultReceivedUnitOfMeasure:
        fallbackData?.receivedUnitOfMeasure ||
        canonicalAccountingUnit ||
        canonicalUnitOfMeasure,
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
    requiresAccountingQuantity: Boolean(canonicalAccountingUnit),
    defaultReceivedUnitOfMeasure:
      canonicalAccountingUnit || canonicalUnitOfMeasure,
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
  const [unitConversions, setUnitConversions] = useState([]);
  const [unitConversionId, setUnitConversionId] = useState("");
  const [isLoadingConversions, setIsLoadingConversions] = useState(false);
  const [conversionLoadError, setConversionLoadError] = useState("");
  const [itemNumber, setItemNumber] = useState("");
  const [receivedQuantity, setReceivedQuantity] = useState("1");
  const [receivedUnitOfMeasure, setReceivedUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [consumableUnitOfMeasure, setConsumableUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [accountingQuantity, setAccountingQuantity] = useState("");
  const [accountingUnitOfMeasure, setAccountingUnitOfMeasure] = useState("");
  const [status, setStatus] = useState(DEFAULT_INTAKE_STATUS);
  const [lotNumber, setLotNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [serialNumbersText, setSerialNumbersText] = useState("");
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

  const showAccountingFields =
    !selectedItem || Boolean(fieldRules.canonicalAccountingUnit);
  const showLotField = !selectedItem || fieldRules.requiresLot;
  const showSerialField = !selectedItem || fieldRules.requiresSerial;
  const showExpirationField = !selectedItem || fieldRules.requiresExpiry;

  const needsUnitConversion =
    Boolean(fieldRules.canonicalAccountingUnit) &&
    fieldRules.canonicalAccountingUnit !== fieldRules.canonicalUnitOfMeasure;

  const availableReceivedUnitOptions = useMemo(() => {
    if (!selectedItem) {
      return UNIT_OF_MEASURE_OPTIONS;
    }

    const units = new Set([
      fieldRules.canonicalUnitOfMeasure,
      fieldRules.canonicalAccountingUnit,
    ]);

    return UNIT_OF_MEASURE_OPTIONS.filter((option) => units.has(option.value));
  }, [
    fieldRules.canonicalAccountingUnit,
    fieldRules.canonicalUnitOfMeasure,
    selectedItem,
  ]);

  const matchingUnitConversions = unitConversions.filter(
    (conversion) =>
      conversion?.accountingUom === fieldRules.canonicalAccountingUnit &&
      conversion?.consumableUom === fieldRules.canonicalUnitOfMeasure
  );
  const selectedConversion = matchingUnitConversions.find(
    (conversion) => String(conversion?.id) === String(unitConversionId)
  );
  const selectedConversionRate = Number(selectedConversion?.conversionRate);
  const conversionRateIsValid =
    Number.isFinite(selectedConversionRate) && selectedConversionRate > 0;
  const quantityToConvert = needsUnitConversion
    ? accountingQuantity
    : fieldRules.canonicalAccountingUnit
      ? accountingQuantity
      : receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure
        ? receivedQuantity
        : "";
  const quantityConversionRate = needsUnitConversion
    ? conversionRateIsValid
      ? selectedConversionRate
      : null
    : fieldRules.canonicalAccountingUnit
      ? 1
      : receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure
        ? 1
        : null;
  const consumableQuantity =
    quantityConversionRate !== null &&
    quantityToConvert !== "" &&
    Number.isFinite(Number(quantityToConvert))
      ? String(
          Number(
            (Number(quantityToConvert) * quantityConversionRate).toFixed(6)
          )
        )
      : "";

  const resetForm = useCallback(() => {
    setItemNumber("");
    setReceivedQuantity("1");
    setReceivedUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setUnitConversionId("");
    setConsumableUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setAccountingQuantity("");
    setAccountingUnitOfMeasure("");
    setStatus(DEFAULT_INTAKE_STATUS);
    setLotNumber("");
    setSerialNumber("");
    setSerialNumbersText("");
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
    if (!selectedItem?.id) {
      setUnitConversions([]);
      setConversionLoadError("");
      setIsLoadingConversions(false);
      return undefined;
    }

    let active = true;
    const loadConversions = async () => {
      setIsLoadingConversions(true);
      setConversionLoadError("");
      setUnitConversions([]);
      try {
        const response =
          await itemUnitConversionService.getItemUnitConversions(selectedItem.id);
        if (response?.isError) {
          throw new Error(
            response?.data?.message || "Failed to load unit conversions."
          );
        }
        const payload = response?.data ?? response;
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.results)
            ? payload.results
            : Array.isArray(payload?.content)
              ? payload.content
              : Array.isArray(payload?.data)
                ? payload.data
                : [];
        if (active) {
          setUnitConversions(list);
        }
      } catch (error) {
        console.error("Failed to load item unit conversions:", error);
        if (active) {
          setUnitConversions([]);
          setConversionLoadError(
            error?.response?.data?.message ||
              error?.message ||
              "Failed to load unit conversions."
          );
        }
      } finally {
        if (active) {
          setIsLoadingConversions(false);
        }
      }
    };
    loadConversions();
    return () => {
      active = false;
    };
  }, [selectedItem]);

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
      setConsumableUnitOfMeasure(initialConsumableUom);
      setAccountingQuantity(initialAccountingQty);
      setAccountingUnitOfMeasure(initialAccountingUom);
      setUnitConversionId(
        data?.unitConversionId != null ? String(data.unitConversionId) : ""
      );
      setStatus(data?.status || DEFAULT_INTAKE_STATUS);
      setLotNumber(data?.lotNumber || "");
      setSerialNumber(data?.serialNumber || "");
      setSerialNumbersText(data?.serialNumber || "");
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
      setAccountingUnitOfMeasure(data?.accountingUnitOfMeasure || "");
      return;
    }

    setAccountingUnitOfMeasure(fieldRules.canonicalAccountingUnit);
    if (!fieldRules.canonicalAccountingUnit) {
      setAccountingQuantity("");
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
      setSerialNumbersText("");
    }
  }, [selectedItem, fieldRules, data?.id, data?.accountingUnitOfMeasure]);

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSave = useCallback(async () => {
    const fieldErrors = {};

    if (!itemNumber) {
      fieldErrors.itemNumber = "Item number is required";
    }
    if (isLoadingItems) {
      fieldErrors.itemNumber = "Wait for items to finish loading";
    }
    if (
      !fieldRules.canonicalAccountingUnit &&
      receivedUnitOfMeasure !== fieldRules.canonicalUnitOfMeasure
    ) {
      fieldErrors.receivedUnitOfMeasure =
        `Received unit must match the item's consumable unit (${fieldRules.canonicalUnitOfMeasure})`;
    }
    if (needsUnitConversion && conversionLoadError) {
      fieldErrors.unitConversionId =
        "Could not load this item's conversions. Change the item and try again.";
    } else if (needsUnitConversion && (isLoadingItems || isLoadingConversions)) {
      fieldErrors.unitConversionId = "Wait for this item's conversions to finish loading";
    } else if (needsUnitConversion && !unitConversionId) {
      fieldErrors.unitConversionId =
        matchingUnitConversions.length > 0
          ? "Select a conversion for this item"
          : "Create an item conversion before submitting this intake";
    } else if (needsUnitConversion && !selectedConversion) {
      fieldErrors.unitConversionId =
        "The selected conversion is unavailable for this item's current units";
    }
    if (
      consumableQuantity === "" ||
      Number.isNaN(Number(consumableQuantity)) ||
      Number(consumableQuantity) <= 0
    ) {
      fieldErrors.consumableQuantity = "Calculated consumable quantity must be greater than 0";
    }

    const effectiveAccountingUnit = selectedItem
      ? fieldRules.canonicalAccountingUnit
      : accountingUnitOfMeasure;
    const hasAccountingQty =
      showAccountingFields &&
      accountingQuantity !== "" &&
      accountingQuantity !== null;
    const hasAccountingUom = Boolean(effectiveAccountingUnit);

    if (hasAccountingUom && !hasAccountingQty) {
      fieldErrors.accountingQuantity = `Accounting quantity (${effectiveAccountingUnit}) is required for this item`;
    } else if (hasAccountingQty && !hasAccountingUom) {
      fieldErrors.accountingUnitOfMeasure =
        "Select an accounting unit of measure or clear accounting quantity";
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
      if (data?.id) {
        fieldErrors.serialNumber = "Serial number is required for this item";
      }
    }

    const serialNumbers = serialNumbersText
      .split(/\r?\n/)
      .map((number) => number.trim())
      .filter(Boolean);
    if (fieldRules.requiresSerial && !data?.id) {
      const expectedSerialCount = Number(consumableQuantity);
      if (
        !Number.isInteger(expectedSerialCount) ||
        serialNumbers.length !== expectedSerialCount
      ) {
        fieldErrors.serialNumbers = Number.isInteger(expectedSerialCount)
          ? `Enter exactly ${expectedSerialCount} serial numbers, one per unit`
          : "Serial-tracked intake quantity must be a whole number";
      } else if (new Set(serialNumbers).size !== serialNumbers.length) {
        fieldErrors.serialNumbers = "Serial numbers must be unique";
      }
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

    const effectiveAccountingQuantity =
      hasAccountingQty && hasAccountingUom ? Number(accountingQuantity) : null;
    const normalizedAccountingUnit =
      hasAccountingQty && hasAccountingUom ? effectiveAccountingUnit : null;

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
      consumableQuantity: null,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      accountingQuantity: effectiveAccountingQuantity,
      accountingUnitOfMeasure: normalizedAccountingUnit,
      unitConversionId: unitConversionId ? Number(unitConversionId) : null,
      status,
      lotNumber: effectiveLotNumber,
      ...(data?.id
        ? { serialNumber: effectiveSerialNumber }
        : { serialNumbers: fieldRules.serialDisabled ? [] : serialNumbers }),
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
      consumableQuantity: null,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      accountingQuantity: effectiveAccountingQuantity,
      accountingUnitOfMeasure: normalizedAccountingUnit,
      unitConversionId: unitConversionId ? Number(unitConversionId) : null,
      lotNumber: effectiveLotNumber,
      ...(data?.id
        ? { serialNumber: effectiveSerialNumber }
        : { serialNumbers: fieldRules.serialDisabled ? [] : serialNumbers }),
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
    selectedItem,
    showAccountingFields,
    fieldRules,
    needsUnitConversion,
    unitConversionId,
    matchingUnitConversions,
    selectedConversion,
    isLoadingConversions,
    isLoadingItems,
    conversionLoadError,
    status,
    lotNumber,
    serialNumber,
    serialNumbersText,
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
                    setAccountingQuantity("");
                    setUnitConversionId("");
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

              {conversionLoadError && (
                <div className="col-12">
                  <div className="alert alert-danger mb-0" role="alert">
                    {conversionLoadError}
                  </div>
                </div>
              )}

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

              {needsUnitConversion && (
                <div className="col-12">
                  <label
                    htmlFor="intakeUnitConversionId"
                    className="form-label"
                  >
                    Item Unit Conversion <span className="text-danger">*</span>
                  </label>
                  <select
                    id="intakeUnitConversionId"
                    className={`form-select ${
                      errors?.unitConversionId ? "is-invalid" : ""
                    }`}
                    value={unitConversionId}
                    disabled={
                      isLoadingItems ||
                      isLoadingConversions ||
                      matchingUnitConversions.length === 0
                    }
                    onChange={(event) => {
                      setUnitConversionId(event.target.value);
                      setErrors({});
                    }}
                  >
                    <option value="">
                      {isLoadingConversions
                        ? "Loading conversions..."
                        : conversionLoadError
                          ? "Unable to load conversions"
                        : matchingUnitConversions.length > 0
                          ? "Select a conversion"
                          : "No conversions configured"}
                    </option>
                    {matchingUnitConversions.map((conversion) => (
                      <option key={conversion.id} value={conversion.id}>
                        {conversion.description} (1 {conversion.accountingUom} ={" "}
                        {conversion.conversionRate} {conversion.consumableUom})
                      </option>
                    ))}
                  </select>
                  {errors?.unitConversionId && (
                    <div className="invalid-feedback">
                      {errors.unitConversionId}
                    </div>
                  )}
                  {!isLoadingItems &&
                    !isLoadingConversions &&
                    !conversionLoadError &&
                    matchingUnitConversions.length === 0 && (
                    <div className="form-text">
                      Create a conversion in Inventory &gt; Item Unit Conversions
                      before submitting this intake.
                    </div>
                  )}
                </div>
              )}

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
                  disabled={isLoadingConversions}
                  onChange={(e) => {
                    setReceivedUnitOfMeasure(e.target.value);
                    setErrors({});
                  }}
                >
                  {availableReceivedUnitOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {!availableReceivedUnitOptions.some(
                    (option) => option.value === receivedUnitOfMeasure
                  ) && receivedUnitOfMeasure && (
                    <option value={receivedUnitOfMeasure}>
                      {receivedUnitOfMeasure} (existing intake)
                    </option>
                  )}
                </select>
                {errors?.receivedUnitOfMeasure && (
                  <div className="invalid-feedback">
                    {errors.receivedUnitOfMeasure}
                  </div>
                )}
              </div>

              {showAccountingFields && (
                <>
                  <div className="col-md-6">
                    <TextInput
                      id={"intakeAccountingQuantityId"}
                      type={"number"}
                      step={"any"}
                      label={
                        fieldRules.requiresAccountingQuantity
                          ? "Accounting Quantity *"
                          : "Accounting Quantity"
                      }
                      placeholder={
                        fieldRules.requiresAccountingQuantity
                          ? `Required (${fieldRules.canonicalAccountingUnit})`
                          : "Optional accounting quantity"
                      }
                      errors={errors?.accountingQuantity}
                      required={fieldRules.requiresAccountingQuantity}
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
                    {fieldRules.canonicalAccountingUnit ? (
                      <input
                        id="intakeAccountingUnitOfMeasureId"
                        type="text"
                        readOnly
                        disabled
                        className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                          errors?.accountingUnitOfMeasure ? "is-invalid" : ""
                        }`}
                        value={accountingUnitOfMeasure}
                      />
                    ) : (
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
                    )}
                    {errors?.accountingUnitOfMeasure && (
                      <div className="invalid-feedback">
                        {errors.accountingUnitOfMeasure}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="col-md-6">
                <label
                  htmlFor="intakeConsumableQuantityId"
                  className="form-label"
                >
                  Consumable Quantity (Calculated)
                </label>
                <input
                  id="intakeConsumableQuantityId"
                  type="number"
                  step="any"
                  className={`form-control ${
                    errors?.consumableQuantity ? "is-invalid" : ""
                  }`}
                  placeholder={
                    consumableQuantity
                      ? "Calculated quantity"
                      : needsUnitConversion
                        ? "Select conversion and enter accounting quantity"
                        : fieldRules.canonicalAccountingUnit
                          ? "Enter accounting quantity"
                          : "Enter received quantity in consumable units"
                  }
                  value={consumableQuantity}
                  readOnly
                  disabled
                />
                {errors?.consumableQuantity && (
                  <div className="invalid-feedback">
                    {errors.consumableQuantity}
                  </div>
                )}
                {needsUnitConversion && selectedConversion && (
                  <div className="form-text">
                    Calculated from accounting quantity and the selected conversion.
                  </div>
                )}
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

              {showLotField && (
                <div className="col-md-6">
                  <TextInput
                    id={"intakeLotNumberId"}
                    label={"Lot Number *"}
                    placeholder={"Enter lot number"}
                    errors={errors?.lotNumber}
                    required={fieldRules.requiresLot}
                    disabled={fieldRules.lotDisabled}
                    value={lotNumber}
                    setValue={setLotNumber}
                    onFocus={() => setErrors({})}
                  />
                </div>
              )}

              {showSerialField && data?.id && (
                <div className="col-md-6">
                  <TextInput
                    id={"intakeSerialNumberId"}
                    label={"Serial Number *"}
                    placeholder={"Enter serial number"}
                    errors={errors?.serialNumber}
                    required={fieldRules.requiresSerial}
                    disabled={fieldRules.serialDisabled}
                    value={serialNumber}
                    setValue={setSerialNumber}
                    onFocus={() => setErrors({})}
                  />
                </div>
              )}
              {showSerialField && !data?.id && (
                <div className="col-md-6">
                  <label htmlFor="intakeSerialNumbersId" className="form-label">
                    Serial Numbers *
                  </label>
                  <textarea
                    id="intakeSerialNumbersId"
                    className={`form-control ${
                      errors?.serialNumbers ? "is-invalid" : ""
                    }`}
                    placeholder="Enter one serial number per line"
                    required={fieldRules.requiresSerial}
                    disabled={fieldRules.serialDisabled}
                    rows={4}
                    value={serialNumbersText}
                    onChange={(e) => setSerialNumbersText(e.target.value)}
                    onFocus={() => setErrors({})}
                  />
                  {fieldRules.requiresSerial && (
                    <div className="form-text">
                      Enter {consumableQuantity || "the calculated quantity"} serial
                      number(s), one for each unit received.
                    </div>
                  )}
                  {errors?.serialNumbers && (
                    <div className="invalid-feedback d-block">
                      {errors.serialNumbers}
                    </div>
                  )}
                </div>
              )}

              {showExpirationField && (
                <div className="col-md-6">
                  <label htmlFor="intakeExpirationDateId" className="form-label">
                    Expiration Date <span className="text-danger">*</span>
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
                    <div className="invalid-feedback">
                      {errors.expirationDate}
                    </div>
                  )}
                </div>
              )}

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