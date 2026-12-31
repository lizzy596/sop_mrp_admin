import React, { useState, useCallback, useEffect, useMemo } from "react";
import { Link } from "react-router";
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
  INTAKE_SOURCE_TYPE_OPTIONS,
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
    fallbackData?.unitOfMeasure ||
    DEFAULT_UNIT_OF_MEASURE;

  const canonicalAllocationUnit = item
    ? item?.unitOfAllocation &&
      item.unitOfAllocation !== canonicalUnitOfMeasure
      ? item.unitOfAllocation
      : ""
    : fallbackData?.allocationUnitOfMeasure || "";

  if (!item) {
    return {
      canonicalUnitOfMeasure,
      canonicalAllocationUnit,
      requiresAllocationQuantity: Boolean(canonicalAllocationUnit),
      defaultReceivedUnitOfMeasure:
        fallbackData?.receivedUnitOfMeasure ||
        canonicalAllocationUnit ||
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
  } else if (rawTrackedBy === "NONE" || rawTrackedBy === "UNTRACKED") {
    requiresLot = false;
    requiresSerial = false;
  }

  return {
    canonicalUnitOfMeasure,
    canonicalAllocationUnit,
    requiresAllocationQuantity: Boolean(canonicalAllocationUnit),
    defaultReceivedUnitOfMeasure:
      canonicalAllocationUnit || canonicalUnitOfMeasure,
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
  const [uomOptions, setUomOptions] = useState(UNIT_OF_MEASURE_OPTIONS);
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
  const [initialAllocationQuantity, setInitialAllocationQuantity] = useState("");
  const [remainingAllocationQuantity, setRemainingAllocationQuantity] = useState("");
  const [allocationUnitOfMeasure, setAllocationUnitOfMeasure] = useState("");
  const [remainingConsumableQuantity, setRemainingConsumableQuantity] = useState("");
  const [remainingManuallyEdited, setRemainingManuallyEdited] = useState(false);
  const [status, setStatus] = useState(DEFAULT_INTAKE_STATUS);
  const [lotNumber, setLotNumber] = useState("");
  const [sectionNumber, setSectionNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [serialNumbersText, setSerialNumbersText] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const isEditing = Boolean(data?.id);
  const hasDeductions =
    isEditing &&
    data?.remainingConsumableQuantity !== undefined &&
    data?.remainingConsumableQuantity !== null &&
    data?.initialConsumableQuantity !== undefined &&
    data?.initialConsumableQuantity !== null &&
    Number(data.remainingConsumableQuantity) <
      Number(data.initialConsumableQuantity);

  const selectedItem = useMemo(
    () => itemOptions.find((item) => item?.itemNumber === itemNumber) || null,
    [itemOptions, itemNumber]
  );

  const fieldRules = useMemo(
    () => resolveItemRules(selectedItem, data),
    [selectedItem, data]
  );

  const showAllocationFields =
    !selectedItem || Boolean(fieldRules.canonicalAllocationUnit);
  const showLotField = !selectedItem || fieldRules.requiresLot;
  const showSerialField = !selectedItem || fieldRules.requiresSerial;
  const showExpirationField = !selectedItem || fieldRules.requiresExpiry;

  const needsUnitConversion =
    Boolean(fieldRules.canonicalAllocationUnit) &&
    fieldRules.canonicalAllocationUnit !== fieldRules.canonicalUnitOfMeasure;

  const effectiveUomOptions = useMemo(() => {
    const map = new Map(uomOptions.map((opt) => [opt.value, opt]));
    for (const candidate of [
      fieldRules.canonicalUnitOfMeasure,
      fieldRules.canonicalAllocationUnit,
      receivedUnitOfMeasure,
      allocationUnitOfMeasure,
    ]) {
      const code = candidate ? String(candidate).trim().toUpperCase() : "";
      if (code && !map.has(code)) {
        map.set(code, { value: code, label: code });
      }
    }
    return Array.from(map.values());
  }, [
    uomOptions,
    fieldRules.canonicalUnitOfMeasure,
    fieldRules.canonicalAllocationUnit,
    receivedUnitOfMeasure,
    allocationUnitOfMeasure,
  ]);

  const availableReceivedUnitOptions = useMemo(() => {
    if (!selectedItem) {
      return effectiveUomOptions;
    }

    const units = new Set([
      fieldRules.canonicalUnitOfMeasure,
      fieldRules.canonicalAllocationUnit,
    ]);

    return effectiveUomOptions.filter((option) => units.has(option.value));
  }, [
    effectiveUomOptions,
    fieldRules.canonicalAllocationUnit,
    fieldRules.canonicalUnitOfMeasure,
    selectedItem,
  ]);

  const matchingUnitConversions = unitConversions.filter(
    (conversion) =>
      conversion?.allocationUom === fieldRules.canonicalAllocationUnit &&
      conversion?.consumableUom === fieldRules.canonicalUnitOfMeasure
  );
  const selectedConversion = matchingUnitConversions.find(
    (conversion) => String(conversion?.id) === String(unitConversionId)
  );
  const selectedConversionRate = Number(selectedConversion?.conversionRate);
  const conversionRateIsValid =
    Number.isFinite(selectedConversionRate) && selectedConversionRate > 0;
  const quantityToConvert = needsUnitConversion
    ? initialAllocationQuantity
    : fieldRules.canonicalAllocationUnit
      ? initialAllocationQuantity
      : receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure
        ? receivedQuantity
        : "";
  const quantityConversionRate = needsUnitConversion
    ? conversionRateIsValid
      ? selectedConversionRate
      : null
    : fieldRules.canonicalAllocationUnit
      ? 1
      : receivedUnitOfMeasure === fieldRules.canonicalUnitOfMeasure
        ? 1
        : null;
  const initialConsumableQuantity =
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
    setInitialAllocationQuantity("");
    setRemainingAllocationQuantity("");
    setAllocationUnitOfMeasure("");
    setRemainingConsumableQuantity("");
    setRemainingManuallyEdited(false);
    setStatus(DEFAULT_INTAKE_STATUS);
    setLotNumber("");
    setSectionNumber("");
    setSerialNumber("");
    setSerialNumbersText("");
    setExpirationDate("");
    setSourceType("");
    setSourceId("");
    setDescription("");
    setNotes("");
    setErrors({});
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    const loadInitialLookups = async () => {
      setIsLoadingItems(true);
      try {
        const [itemsRes, uomRes] = await Promise.all([
          itemService.getAllItems({ page: 1, limit: 1000 }),
          itemService.getUnitsOfMeasure().catch(() => null),
        ]);
        if (!active) {
          return;
        }
        setItemOptions(extractItemsList(itemsRes));

        if (uomRes && !uomRes.isError) {
          const uomList = Array.isArray(uomRes?.data)
            ? uomRes.data
            : Array.isArray(uomRes?.data?.results)
              ? uomRes.data.results
              : [];
          const mappedUoms = uomList
            .filter((uom) => uom?.code)
            .map((uom) => {
              const code = String(uom.code).trim().toUpperCase();
              return {
                value: code,
                label: uom?.name ? `${uom.name} (${code})` : code,
              };
            });
          if (mappedUoms.length > 0) {
            setUomOptions(mappedUoms);
          }
        }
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

    loadInitialLookups();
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
        data?.unitOfMeasure ||
        DEFAULT_UNIT_OF_MEASURE;
      const nextInitialAllocationQty =
        data?.initialAllocationQuantity !== undefined &&
        data?.initialAllocationQuantity !== null
          ? String(data.initialAllocationQuantity)
          : "";
      const nextRemainingAllocationQty =
        data?.remainingAllocationQuantity !== undefined &&
        data?.remainingAllocationQuantity !== null
          ? String(data.remainingAllocationQuantity)
          : "";
      const nextAllocationUom = data?.allocationUnitOfMeasure || "";
      const nextRemainingConsumableQty =
        data?.remainingConsumableQuantity !== undefined &&
        data?.remainingConsumableQuantity !== null
          ? String(data.remainingConsumableQuantity)
          : "";

      setItemNumber(data?.itemNumber || "");
      setReceivedQuantity(initialReceivedQty);
      setReceivedUnitOfMeasure(initialReceivedUom);
      setConsumableUnitOfMeasure(initialConsumableUom);
      setInitialAllocationQuantity(nextInitialAllocationQty);
      setRemainingAllocationQuantity(nextRemainingAllocationQty);
      setAllocationUnitOfMeasure(nextAllocationUom);
      setRemainingConsumableQuantity(nextRemainingConsumableQty);
      setRemainingManuallyEdited(false);
      setUnitConversionId(
        data?.unitConversionId != null ? String(data.unitConversionId) : ""
      );
      setStatus(data?.status || DEFAULT_INTAKE_STATUS);
      setLotNumber(data?.lotNumber || "");
      setSectionNumber(
        data?.sectionNumber !== undefined && data?.sectionNumber !== null
          ? String(data.sectionNumber)
          : ""
      );
      setSerialNumber(data?.serialNumber || "");
      setSerialNumbersText(data?.serialNumber || "");
      setExpirationDate(formatDateInput(data?.expirationDate));
      setSourceType(data?.sourceType || "");
      setSourceId(
        data?.sourceId !== undefined && data?.sourceId !== null
          ? String(data.sourceId)
          : ""
      );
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
      setAllocationUnitOfMeasure(data?.allocationUnitOfMeasure || "");
      return;
    }

    setAllocationUnitOfMeasure(fieldRules.canonicalAllocationUnit);
    if (!fieldRules.canonicalAllocationUnit) {
      setInitialAllocationQuantity("");
      setRemainingAllocationQuantity("");
    }

    if (!data?.id) {
      setReceivedUnitOfMeasure(fieldRules.defaultReceivedUnitOfMeasure);
    }

    if (fieldRules.expiryDisabled) {
      setExpirationDate("");
    }
    if (fieldRules.lotDisabled) {
      setLotNumber("");
      setSectionNumber("");
    }
    if (fieldRules.serialDisabled) {
      setSerialNumber("");
      setSerialNumbersText("");
    }
  }, [selectedItem, fieldRules, data?.id, data?.allocationUnitOfMeasure]);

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
      !fieldRules.canonicalAllocationUnit &&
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
      initialConsumableQuantity === "" ||
      Number.isNaN(Number(initialConsumableQuantity)) ||
      Number(initialConsumableQuantity) <= 0
    ) {
      fieldErrors.initialConsumableQuantity =
        "Calculated initial consumable quantity must be greater than 0";
    }

    const effectiveAllocationUnit = selectedItem
      ? fieldRules.canonicalAllocationUnit
      : allocationUnitOfMeasure;
    const hasAllocationQty =
      showAllocationFields &&
      initialAllocationQuantity !== "" &&
      initialAllocationQuantity !== null;
    const hasAllocationUom = Boolean(effectiveAllocationUnit);

    if (hasAllocationUom && !hasAllocationQty) {
      fieldErrors.initialAllocationQuantity = `Initial allocation quantity (${effectiveAllocationUnit}) is required for this item`;
    } else if (hasAllocationQty && !hasAllocationUom) {
      fieldErrors.allocationUnitOfMeasure =
        "Select an allocation unit of measure or clear allocation quantity";
    } else if (
      hasAllocationQty &&
      (Number.isNaN(Number(initialAllocationQuantity)) ||
        Number(initialAllocationQuantity) <= 0)
    ) {
      fieldErrors.initialAllocationQuantity =
        "Initial allocation quantity must be greater than 0";
    }

    let resolvedRemainingConsumable = null;
    let resolvedRemainingAllocation = null;
    if (isEditing) {
      const effectiveRemainingConsumableStr =
        remainingManuallyEdited || hasDeductions
          ? remainingConsumableQuantity
          : status === "CONSUMED"
            ? "0"
            : initialConsumableQuantity;

      if (effectiveRemainingConsumableStr !== "") {
        const parsedRemaining = Number(effectiveRemainingConsumableStr);
        const parsedInitial = Number(initialConsumableQuantity);
        if (Number.isNaN(parsedRemaining) || parsedRemaining < 0) {
          fieldErrors.remainingConsumableQuantity =
            "Remaining consumable quantity must be 0 or greater";
        } else if (
          Number.isFinite(parsedInitial) &&
          parsedRemaining > parsedInitial
        ) {
          fieldErrors.remainingConsumableQuantity =
            "Remaining consumable quantity cannot exceed initial consumable quantity";
        } else if (status === "CONSUMED" && parsedRemaining !== 0) {
          fieldErrors.remainingConsumableQuantity =
            "Remaining consumable quantity must be 0 when status is CONSUMED";
        } else if (status !== "CONSUMED" && parsedRemaining <= 0) {
          fieldErrors.remainingConsumableQuantity =
            "Remaining consumable quantity must be greater than 0 unless status is CONSUMED";
        } else {
          resolvedRemainingConsumable = parsedRemaining;
        }
      }

      if (hasAllocationQty && hasAllocationUom) {
        const effectiveRemainingAllocationStr =
          remainingManuallyEdited || hasDeductions
            ? remainingAllocationQuantity
            : status === "CONSUMED"
              ? "0"
              : initialAllocationQuantity;

        if (effectiveRemainingAllocationStr !== "") {
          const parsedRemAlloc = Number(effectiveRemainingAllocationStr);
          const parsedInitAlloc = Number(initialAllocationQuantity);
          if (Number.isNaN(parsedRemAlloc) || parsedRemAlloc < 0) {
            fieldErrors.remainingAllocationQuantity =
              "Remaining allocation quantity must be 0 or greater";
          } else if (
            Number.isFinite(parsedInitAlloc) &&
            parsedRemAlloc > parsedInitAlloc
          ) {
            fieldErrors.remainingAllocationQuantity =
              "Remaining allocation quantity cannot exceed initial allocation quantity";
          } else if (status === "CONSUMED" && parsedRemAlloc !== 0) {
            fieldErrors.remainingAllocationQuantity =
              "Remaining allocation quantity must be 0 when status is CONSUMED";
          } else {
            resolvedRemainingAllocation = parsedRemAlloc;
          }
        }
      }
    }

    if (fieldRules.requiresExpiry && !expirationDate) {
      fieldErrors.expirationDate = "Expiration date is required for this item";
    }
    if (fieldRules.requiresLot && !lotNumber.trim()) {
      fieldErrors.lotNumber = "Lot number is required for this item";
    }
    if (sectionNumber !== "" && !lotNumber.trim()) {
      fieldErrors.sectionNumber = "Section number requires a lot number";
    }
    if (sourceId !== "" && !sourceType) {
      fieldErrors.sourceType = "Source type is required when source ID is provided";
    }
    if (fieldRules.requiresSerial && !serialNumber.trim()) {
      if (isEditing) {
        fieldErrors.serialNumber = "Serial number is required for this item";
      }
    }

    const serialNumbers = serialNumbersText
      .split(/\r?\n/)
      .map((number) => number.trim())
      .filter(Boolean);
    if (fieldRules.requiresSerial && !isEditing) {
      const expectedSerialCount = Number(initialConsumableQuantity);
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

    const effectiveInitialAllocationQuantity =
      hasAllocationQty && hasAllocationUom
        ? Number(initialAllocationQuantity)
        : null;
    const normalizedAllocationUnit =
      hasAllocationQty && hasAllocationUom ? effectiveAllocationUnit : null;

    const effectiveLotNumber = fieldRules.lotDisabled
      ? null
      : lotNumber.trim() || null;
    const effectiveSectionNumber =
      fieldRules.lotDisabled || !effectiveLotNumber || sectionNumber === ""
        ? null
        : Number(sectionNumber);
    const effectiveSerialNumber = fieldRules.serialDisabled
      ? null
      : serialNumber.trim() || null;
    const effectiveExpirationDate = fieldRules.expiryDisabled
      ? null
      : expirationDate || null;
    const effectiveSourceType = sourceType || null;
    const effectiveSourceId =
      effectiveSourceType && sourceId !== "" ? Number(sourceId) : null;

    const payload = {
      itemNumber,
      receivedQuantity: receivedQuantity === "" ? "" : Number(receivedQuantity),
      receivedUnitOfMeasure,
      initialConsumableQuantity: null,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      initialAllocationQuantity: effectiveInitialAllocationQuantity,
      allocationUnitOfMeasure: normalizedAllocationUnit,
      unitConversionId: unitConversionId ? Number(unitConversionId) : null,
      status,
      lotNumber: effectiveLotNumber,
      sectionNumber: effectiveSectionNumber,
      ...(isEditing
        ? {
            serialNumber: effectiveSerialNumber,
            remainingConsumableQuantity: resolvedRemainingConsumable,
            remainingAllocationQuantity: resolvedRemainingAllocation,
          }
        : { serialNumbers: fieldRules.serialDisabled ? [] : serialNumbers }),
      expirationDate: effectiveExpirationDate,
      sourceType: effectiveSourceType,
      sourceId: effectiveSourceId,
      description: description.trim() || null,
      notes: notes.trim() || null,
      receivedBy: resolvedReceivedBy,
    };

    const validateFn = isEditing
      ? updateItemIntakeValidate
      : createItemIntakeValidate;
    const [value, err] = await validateFn(payload);
    if (err) {
      return setErrors({ [err.path]: err?.message || "Invalid field value" });
    }

    const formattedPayload = {
      ...value,
      receivedUnitOfMeasure,
      initialConsumableQuantity: null,
      consumableUnitOfMeasure: fieldRules.canonicalUnitOfMeasure,
      initialAllocationQuantity: effectiveInitialAllocationQuantity,
      allocationUnitOfMeasure: normalizedAllocationUnit,
      unitConversionId: unitConversionId ? Number(unitConversionId) : null,
      lotNumber: effectiveLotNumber,
      sectionNumber: effectiveSectionNumber,
      sourceType: effectiveSourceType,
      sourceId: effectiveSourceId,
      ...(isEditing
        ? {
            serialNumber: effectiveSerialNumber,
            remainingConsumableQuantity: resolvedRemainingConsumable,
            remainingAllocationQuantity: resolvedRemainingAllocation,
          }
        : { serialNumbers: fieldRules.serialDisabled ? [] : serialNumbers }),
      expirationDate: value.expirationDate
        ? new Date(value.expirationDate).toISOString().slice(0, 10)
        : null,
    };

    try {
      const res = isEditing
        ? await itemIntakeService.updateItemIntake(data.id, formattedPayload)
        : await itemIntakeService.createItemIntake(formattedPayload);

      if (res?.isError) {
        return setErrors({
          form: res?.data?.message || "Failed to save item intake",
        });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      console.error("Failed to save item intake:", error);
      setErrors({ form: error?.message || "Unexpected error occurred" });
    }
  }, [
    itemNumber,
    receivedQuantity,
    receivedUnitOfMeasure,
    initialConsumableQuantity,
    initialAllocationQuantity,
    remainingConsumableQuantity,
    remainingAllocationQuantity,
    remainingManuallyEdited,
    allocationUnitOfMeasure,
    selectedItem,
    showAllocationFields,
    fieldRules,
    needsUnitConversion,
    unitConversionId,
    matchingUnitConversions,
    selectedConversion,
    isLoadingConversions,
    isLoadingItems,
    conversionLoadError,
    isEditing,
    hasDeductions,
    status,
    lotNumber,
    sectionNumber,
    serialNumber,
    serialNumbersText,
    expirationDate,
    sourceType,
    sourceId,
    description,
    notes,
    data,
    handleSubmit,
    closeModal,
  ]);

  const hasCurrentItemInOptions =
    !itemNumber || itemOptions.some((item) => item?.itemNumber === itemNumber);

  const displayedRemainingConsumable =
    remainingManuallyEdited || hasDeductions
      ? remainingConsumableQuantity
      : status === "CONSUMED"
        ? "0"
        : initialConsumableQuantity || remainingConsumableQuantity;

  const displayedRemainingAllocation =
    remainingManuallyEdited || hasDeductions
      ? remainingAllocationQuantity
      : status === "CONSUMED"
        ? "0"
        : initialAllocationQuantity || remainingAllocationQuantity;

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
            {errors?.form && (
              <div className="alert alert-danger" role="alert">
                {errors.form}
              </div>
            )}

            {hasDeductions && (
              <div className="form-text text-muted mb-2">
                Item, unit conversion, and initial quantities cannot be changed
                after deductions have been recorded against this intake.
              </div>
            )}

            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="intakeItemNumberId" className="form-label">
                  Item Number <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeItemNumberId"
                  className={`form-select ${errors?.itemNumber ? "is-invalid" : ""}`}
                  value={itemNumber}
                  disabled={isLoadingItems || hasDeductions}
                  onChange={(e) => {
                    setItemNumber(e.target.value);
                    setInitialAllocationQuantity("");
                    setRemainingAllocationQuantity("");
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
                    const nextStatus = e.target.value;
                    setStatus(nextStatus);
                    if (isEditing && nextStatus === "CONSUMED") {
                      setRemainingConsumableQuantity("0");
                      if (showAllocationFields) {
                        setRemainingAllocationQuantity("0");
                      }
                      setRemainingManuallyEdited(true);
                    }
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
                      hasDeductions ||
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
                        {conversion.description} (1 {conversion.allocationUom} ={" "}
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
                        Create a conversion in{" "}
                        <Link
                          to="/system/unit-conversions"
                          onClick={closeModal}
                        >
                          Item Unit Conversions
                        </Link>{" "}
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
                  disabled={hasDeductions}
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
                  disabled={isLoadingConversions || hasDeductions}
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
                  ) &&
                    receivedUnitOfMeasure && (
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

              {showAllocationFields && (
                <>
                  <div className={isEditing ? "col-md-4" : "col-md-6"}>
                    <TextInput
                      id={"intakeInitialAllocationQuantityId"}
                      type={"number"}
                      step={"any"}
                      label={
                        fieldRules.requiresAllocationQuantity
                          ? "Initial Allocation Qty *"
                          : "Initial Allocation Qty"
                      }
                      placeholder={
                        fieldRules.requiresAllocationQuantity
                          ? `Required (${fieldRules.canonicalAllocationUnit})`
                          : "Optional allocation quantity"
                      }
                      errors={errors?.initialAllocationQuantity}
                      required={fieldRules.requiresAllocationQuantity}
                      disabled={hasDeductions}
                      value={initialAllocationQuantity}
                      setValue={setInitialAllocationQuantity}
                      onFocus={() => setErrors({})}
                    />
                  </div>

                  {isEditing && (
                    <div className="col-md-4">
                      <TextInput
                        id={"intakeRemainingAllocationQuantityId"}
                        type={"number"}
                        min={"0"}
                        step={"any"}
                        label={"Remaining Allocation Qty"}
                        placeholder={"Remaining allocation qty"}
                        errors={errors?.remainingAllocationQuantity}
                        value={displayedRemainingAllocation}
                        setValue={(val) => {
                          setRemainingAllocationQuantity(val);
                          setRemainingManuallyEdited(true);
                        }}
                        onFocus={() => setErrors({})}
                      />
                    </div>
                  )}

                  <div className={isEditing ? "col-md-4" : "col-md-6"}>
                    <label
                      htmlFor="intakeAllocationUnitOfMeasureId"
                      className="form-label"
                    >
                      Allocation Unit of Measure
                    </label>
                    {fieldRules.canonicalAllocationUnit ? (
                      <input
                        id="intakeAllocationUnitOfMeasureId"
                        type="text"
                        readOnly
                        disabled
                        className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                          errors?.allocationUnitOfMeasure ? "is-invalid" : ""
                        }`}
                        value={allocationUnitOfMeasure}
                      />
                    ) : (
                      <select
                        id="intakeAllocationUnitOfMeasureId"
                        className={`form-select ${
                          errors?.allocationUnitOfMeasure ? "is-invalid" : ""
                        }`}
                        value={allocationUnitOfMeasure}
                        disabled={hasDeductions}
                        onChange={(e) => {
                          setAllocationUnitOfMeasure(e.target.value);
                          setErrors({});
                        }}
                      >
                        <option value="">None (optional)</option>
                        {effectiveUomOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                    {errors?.allocationUnitOfMeasure && (
                      <div className="invalid-feedback">
                        {errors.allocationUnitOfMeasure}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className={isEditing ? "col-md-4" : "col-md-6"}>
                <label
                  htmlFor="intakeInitialConsumableQuantityId"
                  className="form-label"
                >
                  Initial Consumable Qty (Calc)
                </label>
                <input
                  id="intakeInitialConsumableQuantityId"
                  type="number"
                  step="any"
                  className={`form-control ${
                    errors?.initialConsumableQuantity ? "is-invalid" : ""
                  }`}
                  placeholder={
                    initialConsumableQuantity
                      ? "Calculated quantity"
                      : needsUnitConversion
                        ? "Select conversion and enter allocation qty"
                        : fieldRules.canonicalAllocationUnit
                          ? "Enter initial allocation qty"
                          : "Enter received quantity in consumable units"
                  }
                  value={initialConsumableQuantity}
                  readOnly
                  disabled
                />
                {errors?.initialConsumableQuantity && (
                  <div className="invalid-feedback">
                    {errors.initialConsumableQuantity}
                  </div>
                )}
                {needsUnitConversion && selectedConversion && (
                  <div className="form-text">
                    Calculated from initial allocation quantity and the selected
                    conversion.
                  </div>
                )}
              </div>

              {isEditing && (
                <div className="col-md-4">
                  <TextInput
                    id={"intakeRemainingConsumableQuantityId"}
                    type={"number"}
                    min={"0"}
                    step={"any"}
                    label={"Remaining Consumable Qty"}
                    placeholder={"Remaining consumable qty"}
                    errors={errors?.remainingConsumableQuantity}
                    value={displayedRemainingConsumable}
                    setValue={(val) => {
                      setRemainingConsumableQuantity(val);
                      setRemainingManuallyEdited(true);
                    }}
                    onFocus={() => setErrors({})}
                  />
                </div>
              )}

              <div className={isEditing ? "col-md-4" : "col-md-6"}>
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
                <>
                  <div className="col-md-6">
                    <TextInput
                      id={"intakeLotNumberId"}
                      label={
                        fieldRules.requiresLot ? "Lot Number *" : "Lot Number"
                      }
                      placeholder={"Enter lot number"}
                      errors={errors?.lotNumber}
                      required={fieldRules.requiresLot}
                      disabled={fieldRules.lotDisabled}
                      value={lotNumber}
                      setValue={(val) => {
                        setLotNumber(val);
                        if (!val.trim()) {
                          setSectionNumber("");
                        }
                      }}
                      onFocus={() => setErrors({})}
                    />
                  </div>

                  <div className="col-md-6">
                    <TextInput
                      id={"intakeSectionNumberId"}
                      type={"number"}
                      min={"1"}
                      step={"1"}
                      label={"Section Number"}
                      placeholder={"Optional section # (requires lot)"}
                      errors={errors?.sectionNumber}
                      disabled={fieldRules.lotDisabled || !lotNumber.trim()}
                      value={sectionNumber}
                      setValue={setSectionNumber}
                      onFocus={() => setErrors({})}
                    />
                  </div>
                </>
              )}

              {showSerialField && isEditing && (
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
              {showSerialField && !isEditing && (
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
                      Enter{" "}
                      {initialConsumableQuantity || "the calculated quantity"}{" "}
                      serial number(s), one for each unit received.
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

              <div className="col-md-6">
                <label htmlFor="intakeSourceTypeId" className="form-label">
                  Source Type
                </label>
                <select
                  id="intakeSourceTypeId"
                  className={`form-select ${errors?.sourceType ? "is-invalid" : ""}`}
                  value={sourceType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setSourceType(nextType);
                    if (!nextType) {
                      setSourceId("");
                    }
                    setErrors({});
                  }}
                >
                  <option value="">None (optional)</option>
                  {INTAKE_SOURCE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.sourceType && (
                  <div className="invalid-feedback">{errors.sourceType}</div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeSourceIdId"}
                  type={"number"}
                  min={"1"}
                  step={"1"}
                  label={"Source ID"}
                  placeholder={"Optional source ID"}
                  errors={errors?.sourceId}
                  disabled={!sourceType}
                  value={sourceId}
                  setValue={setSourceId}
                  onFocus={() => setErrors({})}
                />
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
