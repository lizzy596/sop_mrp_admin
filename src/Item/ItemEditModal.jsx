import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import { createItemValidate } from "./item.validation";
import itemService from "./item.service";
import uomService from "../UOM/uom.service";
import {
  ITEM_TYPES,
  DEFAULT_ITEM_TYPE,
  CONSUMPTION_MODE_OPTIONS,
  DEFAULT_CONSUMPTION_MODE,
  DEFAULT_IS_ALLOCATED,
  TRACKED_BY_OPTIONS,
  DEFAULT_TRACKED_BY,
  DEFAULT_UNIT_OF_MEASURE,
  DEFAULT_HAS_EXPIRY,
  DEFAULT_SAFETY_STOCK,
} from "./item.constants";

const LOCKED_FIELDS_MESSAGE =
  "Unit of Measure, Unit of Allocation, Tracked By, and Has Expiry Date cannot be changed once intake records exist. Consumption Mode and Allocated can only be changed when there are no intake records, open work orders, or open allocations.";

const toHasExpiryChoice = (value) => {
  if (value === true || value === "YES") {
    return "YES";
  }
  if (value === false || value === "NO") {
    return "NO";
  }
  return "";
};

const resolveFallbackAllocationUom = (unitOfMeasure, options = []) => {
  const distinct = options.find((opt) => opt.value !== unitOfMeasure);
  return distinct?.value || "";
};

const ItemEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [uomOptions, setUomOptions] = useState([]);
  const [isLoadingUoms, setIsLoadingUoms] = useState(false);
  const [uomLoadError, setUomLoadError] = useState("");
  const [itemNumber, setItemNumber] = useState("");
  const [itemType, setItemType] = useState(DEFAULT_ITEM_TYPE);
  const [consumptionMode, setConsumptionMode] = useState(
    DEFAULT_CONSUMPTION_MODE
  );
  const [isAllocated, setIsAllocated] = useState(DEFAULT_IS_ALLOCATED);
  const [trackedBy, setTrackedBy] = useState(DEFAULT_TRACKED_BY);
  const [hasExpiry, setHasExpiry] = useState(
    DEFAULT_HAS_EXPIRY === null ? null : DEFAULT_HAS_EXPIRY
  );
  const [safetyStock, setSafetyStock] = useState(String(DEFAULT_SAFETY_STOCK));
  const [unitOfMeasure, setUnitOfMeasure] = useState(DEFAULT_UNIT_OF_MEASURE);
  const [sameAsUnitOfMeasure, setSameAsUnitOfMeasure] = useState(true);
  const [unitOfAllocation, setUnitOfAllocation] = useState("");
  const [description, setDescription] = useState("");

  const isEditing = Boolean(data?.id);
  const isLockedByQuantity = isEditing && Number(data?.quantity) > 0;
  const isReusable = consumptionMode === "REUSABLE";

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;

    const loadUnitsOfMeasure = async () => {
      setIsLoadingUoms(true);
      setUomLoadError("");
      try {
        const res = await uomService.getAllUoms();
        if (!active) return;
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load units of measure."
          );
        }
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.results)
            ? res.data.results
            : [];
        const mapped = list
          .filter((uom) => uom?.code)
          .map((uom) => {
            const code = String(uom.code).trim().toUpperCase();
            return {
              value: code,
              label: uom?.name ? `${uom.name} (${code})` : code,
            };
          });
        setUomOptions(mapped);

        if (mapped.length > 0 && !data?.id) {
          setUnitOfMeasure((prev) => {
            if (prev && mapped.some((opt) => opt.value === prev)) {
              return prev;
            }
            const defaultMatch = mapped.find(
              (opt) => opt.value === DEFAULT_UNIT_OF_MEASURE
            );
            return defaultMatch?.value || mapped[0].value;
          });
        }
      } catch (loadError) {
        console.error("Failed to load units of measure:", loadError);
        if (active) {
          setUomOptions([]);
          setUomLoadError(
            loadError?.response?.data?.message ||
              loadError?.message ||
              "Failed to load units of measure from server."
          );
        }
      } finally {
        if (active) setIsLoadingUoms(false);
      }
    };

    loadUnitsOfMeasure();
    return () => {
      active = false;
    };
  }, [isOpen, data?.id]);

  const effectiveUomOptions = useMemo(() => {
    const map = new Map(uomOptions.map((opt) => [opt.value, opt]));
    if (isEditing) {
      for (const candidate of [data?.unitOfMeasure, data?.unitOfAllocation]) {
        const code = candidate ? String(candidate).trim().toUpperCase() : "";
        if (code && !map.has(code)) {
          map.set(code, { value: code, label: code });
        }
      }
    }
    return Array.from(map.values());
  }, [uomOptions, isEditing, data?.unitOfMeasure, data?.unitOfAllocation]);

  const allocationUomOptions = useMemo(
    () => effectiveUomOptions.filter((opt) => opt.value !== unitOfMeasure),
    [effectiveUomOptions, unitOfMeasure]
  );

  const resetForm = useCallback(() => {
    setItemNumber("");
    setItemType(DEFAULT_ITEM_TYPE);
    setConsumptionMode(DEFAULT_CONSUMPTION_MODE);
    setIsAllocated(DEFAULT_IS_ALLOCATED);
    setTrackedBy(DEFAULT_TRACKED_BY);
    setHasExpiry(null);
    setSafetyStock(String(DEFAULT_SAFETY_STOCK));
    setUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setSameAsUnitOfMeasure(true);
    setUnitOfAllocation("");
    setDescription("");
    setErrors({});
  }, []);

  useEffect(() => {
    if (data) {
      const hasAllocationUom = Boolean(
        data?.unitOfAllocation && String(data.unitOfAllocation).trim() !== ""
      );
      const nextUom = data?.unitOfMeasure || DEFAULT_UNIT_OF_MEASURE;
      const nextConsumptionMode =
        data?.consumptionMode || DEFAULT_CONSUMPTION_MODE;
      const nextIsAllocated =
        nextConsumptionMode === "REUSABLE"
          ? true
          : Boolean(data?.isAllocated ?? DEFAULT_IS_ALLOCATED);

      setItemNumber(data?.itemNumber || "");
      setItemType(data?.itemType || DEFAULT_ITEM_TYPE);
      setConsumptionMode(nextConsumptionMode);
      setIsAllocated(nextIsAllocated);
      setTrackedBy(data?.trackedBy || DEFAULT_TRACKED_BY);
      setHasExpiry(
        data?.hasExpiry !== undefined && data?.hasExpiry !== null
          ? Boolean(data.hasExpiry)
          : null
      );
      setSafetyStock(
        data?.safetyStock !== undefined && data?.safetyStock !== null
          ? String(data.safetyStock)
          : String(DEFAULT_SAFETY_STOCK)
      );
      setUnitOfMeasure(nextUom);
      setSameAsUnitOfMeasure(!hasAllocationUom);
      setUnitOfAllocation(
        hasAllocationUom ? String(data.unitOfAllocation).trim() : ""
      );
      setDescription(data?.description || "");
    } else {
      resetForm();
    }
    setErrors({});
  }, [data, isOpen, resetForm]);

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSaveItem = useCallback(async () => {
    if (hasExpiry === null || hasExpiry === undefined) {
      return setErrors({
        hasExpiry: "Please select Yes or No for Has Expiry Date",
      });
    }

    const effectiveIsAllocated =
      consumptionMode === "REUSABLE" ? true : Boolean(isAllocated);
    const effectiveSameAsUnitOfMeasure =
      !effectiveIsAllocated || sameAsUnitOfMeasure;

    const trimmedAllocationUom =
      unitOfAllocation && String(unitOfAllocation).trim() !== ""
        ? String(unitOfAllocation).trim().toUpperCase()
        : resolveFallbackAllocationUom(unitOfMeasure, effectiveUomOptions);

    if (!effectiveSameAsUnitOfMeasure && !trimmedAllocationUom) {
      return setErrors({
        unitOfAllocation: "Please select a Unit of Allocation",
      });
    }

    if (
      !effectiveSameAsUnitOfMeasure &&
      trimmedAllocationUom === unitOfMeasure
    ) {
      return setErrors({
        unitOfAllocation:
          "Unit of Allocation must be different from Unit of Measure",
      });
    }

    const payload = {
      itemNumber,
      itemType,
      consumptionMode,
      isAllocated: effectiveIsAllocated,
      trackedBy,
      hasExpiry,
      safetyStock: safetyStock === "" ? "" : Number(safetyStock),
      unitOfMeasure,
      description,
      ...(effectiveSameAsUnitOfMeasure
        ? {}
        : { unitOfAllocation: trimmedAllocationUom }),
    };

    const [value, err] = await createItemValidate(payload);
    if (err) {
      const message =
        err?.type === "number" || err?.type === "min"
          ? err?.message || "Must be a valid number"
          : err?.message || "Field is required";
      return setErrors({ [err.path]: message });
    }

    const validatedPayload =
      value && typeof value === "object" ? { ...value } : { ...payload };

    const requestBody = data?.id
      ? {
          ...validatedPayload,
          unitOfAllocation: effectiveSameAsUnitOfMeasure
            ? null
            : trimmedAllocationUom,
        }
      : effectiveSameAsUnitOfMeasure
        ? Object.fromEntries(
            Object.entries(validatedPayload).filter(
              ([key]) => key !== "unitOfAllocation"
            )
          )
        : {
            ...validatedPayload,
            unitOfAllocation: trimmedAllocationUom,
          };

    try {
      const res = data?.id
        ? await itemService.updateItem(data.id, requestBody)
        : await itemService.createItem(requestBody);

      if (res?.isError) {
        const backendMessage = res?.data?.message || "An error occurred";
        if (backendMessage.toLowerCase().includes("intake records")) {
          return setErrors({ form: LOCKED_FIELDS_MESSAGE });
        }
        return setErrors({ form: backendMessage });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      setErrors({ form: error?.message || "An unexpected error occurred" });
    }
  }, [
    itemNumber,
    itemType,
    consumptionMode,
    isAllocated,
    trackedBy,
    hasExpiry,
    safetyStock,
    unitOfMeasure,
    sameAsUnitOfMeasure,
    unitOfAllocation,
    effectiveUomOptions,
    description,
    data,
    handleSubmit,
    closeModal,
  ]);

  const selectedExpiryChoice = toHasExpiryChoice(hasExpiry);

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <span>
  {title} :{" "}
  {data?.itemNumber && (
    <strong>{data.itemNumber}</strong>
  )}
</span>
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

            {uomLoadError && (
              <div className="alert alert-danger" role="alert">
                {uomLoadError}
              </div>
            )}

            {isLockedByQuantity && (
              <div className="form-text text-muted mb-2">
                {LOCKED_FIELDS_MESSAGE}
              </div>
            )}

            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-12">
                <TextInput
                  id={"itemNumberId"}
                  label={"Item Number"}
                  placeholder={"Enter item number"}
                  errors={errors?.itemNumber}
                  required={true}
                  value={itemNumber}
                  setValue={setItemNumber}
                  onFocus={() => setErrors({})}
                />
              </div>

              {/* Item Type Dropdown */}
              <div className="col-md-6">
                <label htmlFor="itemTypeId" className="form-label">
                  Item Type <span className="text-danger">*</span>
                </label>
                <select
                  id="itemTypeId"
                  className={`form-select ${errors?.itemType ? "is-invalid" : ""}`}
                  value={itemType}
                  onChange={(e) => {
                    setItemType(e.target.value);
                    setErrors({});
                  }}
                >
                  {ITEM_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
                {errors?.itemType && (
                  <div className="invalid-feedback">{errors.itemType}</div>
                )}
              </div>

              {/* Consumption Mode Dropdown */}
              <div className="col-md-6">
                <label htmlFor="itemConsumptionModeId" className="form-label">
                  Consumption Mode <span className="text-danger">*</span>
                </label>
                <select
                  id="itemConsumptionModeId"
                  disabled={isLockedByQuantity}
                  className={`form-select ${
                    errors?.consumptionMode ? "is-invalid" : ""
                  }`}
                  value={consumptionMode}
                  onChange={(e) => {
                    const nextMode = e.target.value;
                    setConsumptionMode(nextMode);
                    if (nextMode === "REUSABLE") {
                      setIsAllocated(true);
                    }
                    setErrors({});
                  }}
                >
                  {CONSUMPTION_MODE_OPTIONS.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
                {errors?.consumptionMode && (
                  <div className="invalid-feedback">
                    {errors.consumptionMode}
                  </div>
                )}
                {isEditing && (
                  <div className="form-text">
                    Can only be changed when the item has no intake records,
                    open work orders, or open allocations.
                  </div>
                )}
              </div>

              {/* Allocated Yes/No Selection */}
              <div className="col-md-12">
                <span className="form-label d-block">
                  Allocated <span className="text-danger">*</span>
                </span>
                <div className="d-flex gap-4">
                  <div className="form-check">
                    <input
                      id="itemIsAllocatedYesId"
                      name="itemIsAllocated"
                      type="radio"
                      disabled={isLockedByQuantity || isReusable}
                      className={`form-check-input ${
                        errors?.isAllocated ? "is-invalid" : ""
                      }`}
                      checked={Boolean(isAllocated)}
                      onChange={() => {
                        setIsAllocated(true);
                        setErrors({});
                      }}
                    />
                    <label
                      htmlFor="itemIsAllocatedYesId"
                      className="form-check-label"
                    >
                      Yes
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      id="itemIsAllocatedNoId"
                      name="itemIsAllocated"
                      type="radio"
                      disabled={isLockedByQuantity || isReusable}
                      className={`form-check-input ${
                        errors?.isAllocated ? "is-invalid" : ""
                      }`}
                      checked={!isAllocated}
                      onChange={() => {
                        setIsAllocated(false);
                        setSameAsUnitOfMeasure(true);
                        setErrors({});
                      }}
                    />
                    <label
                      htmlFor="itemIsAllocatedNoId"
                      className="form-check-label"
                    >
                      No
                    </label>
                  </div>
                </div>
                {isReusable && (
                  <div className="form-text">
                    Reusable items must be allocated.
                  </div>
                )}
                {!isReusable && isEditing && (
                  <div className="form-text">
                    Can only be changed when the item has no intake records,
                    open work orders, or open allocations.
                  </div>
                )}
                {errors?.isAllocated && (
                  <div className="invalid-feedback d-block">
                    {errors.isAllocated}
                  </div>
                )}
              </div>

              {/* Unit of Measure Dropdown */}
              <div className="col-md-6">
                <label htmlFor="itemUnitOfMeasureId" className="form-label">
                  Unit of Measure <span className="text-danger">*</span>
                </label>
                <select
                  id="itemUnitOfMeasureId"
                  disabled={
                    isLockedByQuantity ||
                    isLoadingUoms ||
                    effectiveUomOptions.length === 0
                  }
                  className={`form-select ${errors?.unitOfMeasure ? "is-invalid" : ""}`}
                  value={unitOfMeasure}
                  onChange={(e) => {
                    const nextUom = e.target.value;
                    setUnitOfMeasure(nextUom);
                    if (!sameAsUnitOfMeasure && unitOfAllocation === nextUom) {
                      setUnitOfAllocation(
                        resolveFallbackAllocationUom(nextUom, effectiveUomOptions)
                      );
                    }
                    setErrors({});
                  }}
                >
                  {isLoadingUoms ? (
                    <option value="">Loading units of measure...</option>
                  ) : effectiveUomOptions.length === 0 ? (
                    <option value="">No units of measure available</option>
                  ) : (
                    effectiveUomOptions.map((uom) => (
                      <option key={uom.value} value={uom.value}>
                        {uom.label}
                      </option>
                    ))
                  )}
                </select>
                {errors?.unitOfMeasure && (
                  <div className="invalid-feedback">{errors.unitOfMeasure}</div>
                )}
              </div>

              {/* Unit of Allocation */}
              {(isReusable || Boolean(isAllocated)) && (
                <div className="col-md-6">
                  <span className="form-label d-block mb-1">
                    Unit of Allocation
                  </span>
                  <div className="form-text mt-0 mb-2">
                    Same As Unit of Measure?
                  </div>
                  <div className="d-flex gap-4 mb-2">
                    <div className="form-check">
                      <input
                        id="sameAsUnitOfMeasureYesId"
                        name="sameAsUnitOfMeasure"
                        type="radio"
                        disabled={isLockedByQuantity}
                        className="form-check-input"
                        checked={sameAsUnitOfMeasure}
                        onChange={() => {
                          setSameAsUnitOfMeasure(true);
                          setErrors({});
                        }}
                      />
                      <label
                        htmlFor="sameAsUnitOfMeasureYesId"
                        className="form-check-label"
                      >
                        Yes
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        id="sameAsUnitOfMeasureNoId"
                        name="sameAsUnitOfMeasure"
                        type="radio"
                        disabled={isLockedByQuantity}
                        className="form-check-input"
                        checked={!sameAsUnitOfMeasure}
                        onChange={() => {
                          setSameAsUnitOfMeasure(false);
                          setUnitOfAllocation((prev) =>
                            prev && prev !== unitOfMeasure
                              ? prev
                              : resolveFallbackAllocationUom(
                                  unitOfMeasure,
                                  effectiveUomOptions
                                )
                          );
                          setErrors({});
                        }}
                      />
                      <label
                        htmlFor="sameAsUnitOfMeasureNoId"
                        className="form-check-label"
                      >
                        No
                      </label>
                    </div>
                  </div>

                  {!sameAsUnitOfMeasure && (
                    <>
                      <select
                        id="itemUnitOfAllocationId"
                        aria-label="Unit of Allocation"
                        disabled={
                          isLockedByQuantity ||
                          isLoadingUoms ||
                          allocationUomOptions.length === 0
                        }
                        className={`form-select ${
                          errors?.unitOfAllocation ? "is-invalid" : ""
                        }`}
                        value={unitOfAllocation}
                        onChange={(e) => {
                          setUnitOfAllocation(e.target.value);
                          setErrors({});
                        }}
                      >
                        {isLoadingUoms ? (
                          <option value="">Loading units of measure...</option>
                        ) : allocationUomOptions.length === 0 ? (
                          <option value="">No other units available</option>
                        ) : (
                          allocationUomOptions.map((uom) => (
                            <option key={uom.value} value={uom.value}>
                              {uom.label}
                            </option>
                          ))
                        )}
                      </select>
                      {errors?.unitOfAllocation && (
                        <div className="invalid-feedback">
                          {errors.unitOfAllocation}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Tracked By Dropdown */}
              <div className="col-md-6">
                <label htmlFor="itemTrackedById" className="form-label">
                  Tracked By <span className="text-danger">*</span>
                </label>
                <select
                  id="itemTrackedById"
                  disabled={isLockedByQuantity}
                  className={`form-select ${errors?.trackedBy ? "is-invalid" : ""}`}
                  value={trackedBy}
                  onChange={(e) => {
                    setTrackedBy(e.target.value);
                    setErrors({});
                  }}
                >
                  {TRACKED_BY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.trackedBy && (
                  <div className="invalid-feedback">{errors.trackedBy}</div>
                )}
              </div>

              {/* Safety Stock Input */}
              <div className="col-md-6">
                <TextInput
                  id={"itemSafetyStockId"}
                  type={"number"}
                  min={"0"}
                  step={"any"}
                  label={"Safety Stock"}
                  placeholder={"Enter safety stock"}
                  errors={errors?.safetyStock}
                  required={true}
                  value={safetyStock}
                  setValue={setSafetyStock}
                  onFocus={() => setErrors({})}
                />
              </div>

              {/* Has Expiry Yes/No Selection */}
              <div className="col-md-12">
                <span className="form-label d-block">
                  Has Expiry Date <span className="text-danger">*</span>
                </span>
                <div className="d-flex gap-4">
                  <div className="form-check">
                    <input
                      id="itemHasExpiryYesId"
                      name="itemHasExpiry"
                      type="radio"
                      disabled={isLockedByQuantity}
                      className={`form-check-input ${errors?.hasExpiry ? "is-invalid" : ""}`}
                      checked={selectedExpiryChoice === "YES"}
                      onChange={() => {
                        setHasExpiry(true);
                        setErrors({});
                      }}
                    />
                    <label htmlFor="itemHasExpiryYesId" className="form-check-label">
                      Yes
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      id="itemHasExpiryNoId"
                      name="itemHasExpiry"
                      type="radio"
                      disabled={isLockedByQuantity}
                      className={`form-check-input ${errors?.hasExpiry ? "is-invalid" : ""}`}
                      checked={selectedExpiryChoice === "NO"}
                      onChange={() => {
                        setHasExpiry(false);
                        setErrors({});
                      }}
                    />
                    <label htmlFor="itemHasExpiryNoId" className="form-check-label">
                      No
                    </label>
                  </div>
                </div>
                {errors?.hasExpiry && (
                  <div className="invalid-feedback d-block">{errors.hasExpiry}</div>
                )}
              </div>

              <div className="col-md-12">
                <TextInput
                  id={"itemDescriptionId"}
                  label={"Description"}
                  placeholder={"Enter item description"}
                  errors={errors?.description}
                  value={description}
                  setValue={setDescription}
                  onFocus={() => setErrors({})}
                />
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isLoadingUoms || effectiveUomOptions.length === 0}
              onClick={handleSaveItem}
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

export default ItemEditModal;