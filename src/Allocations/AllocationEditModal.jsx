import { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import authService from "../Auth/auth.service";
import allocationService from "./allocation.service";
import itemService from "../Item/item.service";
import itemIntakeService from "../ItemIntake/itemIntake.service";
import uomService from "../UOM/uom.service";
import userService from "../User/user.service";
import {
  ALLOCATION_CREATE_TYPE_OPTIONS,
  ALLOCATION_UNIT_OF_MEASURE_OPTIONS,
  DEFAULT_CONSUMABLE_UNIT_OF_MEASURE,
} from "./allocation.constants";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const getAllocationTypeForItem = (item) => {
  if (!item) return "ISSUED";
  return String(item?.consumptionMode ?? "").toUpperCase() === "REUSABLE"
    ? "CHECKED_OUT"
    : "ISSUED";
};

const AllocationEditModalContent = ({ toggle, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [uomOptions, setUomOptions] = useState(
    ALLOCATION_UNIT_OF_MEASURE_OPTIONS
  );
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [availableIntakes, setAvailableIntakes] = useState([]);
  const [isLoadingIntakes, setIsLoadingIntakes] = useState(false);
  const [itemLoadError, setItemLoadError] = useState("");
  const [userLoadError, setUserLoadError] = useState("");
  const [intakeLoadError, setIntakeLoadError] = useState("");
  const [itemId, setItemId] = useState("");
  const [workOrderId, setWorkOrderId] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [issuedByEmail, setIssuedByEmail] = useState(
    () => authService.userValue?.email || ""
  );
  const [allocationType, setAllocationType] = useState("ISSUED");
  const [consumableQuantity, setConsumableQuantity] = useState("");
  const [consumableUnitOfMeasure, setConsumableUnitOfMeasure] = useState(
    DEFAULT_CONSUMABLE_UNIT_OF_MEASURE
  );
  const [allocationQuantity, setAllocationQuantity] = useState("");
  const [allocationUnitOfMeasure, setAllocationUnitOfMeasure] = useState("");
  const [lotNumbers, setLotNumbers] = useState([]);
  const [serialNumbers, setSerialNumbers] = useState([]);
  const [notes, setNotes] = useState("");

  const selectedItem = useMemo(
    () => items.find((item) => String(item?.id) === String(itemId)) || null,
    [items, itemId]
  );

  const itemAllocationUnit = useMemo(
    () => (selectedItem ? selectedItem?.unitOfAllocation || "" : ""),
    [selectedItem]
  );
  const itemNeedsAllocationUnit = Boolean(
    itemAllocationUnit && itemAllocationUnit !== selectedItem?.unitOfMeasure
  );
  const isLotTracked = selectedItem?.trackedBy === "LOT";
  const isSerialTracked = selectedItem?.trackedBy === "SERIAL";
  const expectedAllocationType = selectedItem
    ? getAllocationTypeForItem(selectedItem)
    : null;

  const availableLotNumbers = useMemo(
    () => [
      ...new Set(
        availableIntakes.map((intake) => intake?.lotNumber).filter(Boolean)
      ),
    ],
    [availableIntakes]
  );
  const availableSerialNumbers = useMemo(
    () => [
      ...new Set(
        availableIntakes.map((intake) => intake?.serialNumber).filter(Boolean)
      ),
    ],
    [availableIntakes]
  );

  const allocatableItems = useMemo(
    () =>
      items.filter(
        (item) =>
          (item?.isAllocated === true || item?.is_allocated === true) &&
          Number(item?.quantity) > 0
      ),
    [items]
  );

  const userEmails = useMemo(
    () =>
      users.filter(
        (user) => typeof user?.email === "string" && user.email.trim() !== ""
      ),
    [users]
  );

  const effectiveUomOptions = useMemo(() => {
    const map = new Map(uomOptions.map((opt) => [opt.value, opt]));
    for (const candidate of [consumableUnitOfMeasure, allocationUnitOfMeasure]) {
      const code = String(candidate ?? "").trim().toUpperCase();
      if (code && !map.has(code)) {
        map.set(code, { value: code, label: code });
      }
    }
    return Array.from(map.values());
  }, [uomOptions, consumableUnitOfMeasure, allocationUnitOfMeasure]);

  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      setIsLoadingItems(true);
      setIsLoadingUsers(true);
      setItemLoadError("");
      setUserLoadError("");
      try {
        const [itemsRes, usersRes, uomsRes] = await Promise.all([
          itemService.getAllItems({ page: 1, limit: 1000 }),
          userService.getAllUsers({ page: 1, limit: 1000 }),
          uomService.getAllUoms(),
        ]);
        if (!active) return;

        if (itemsRes?.isError) {
          setItems([]);
          setItemLoadError(
            itemsRes?.data?.message || "Failed to load items."
          );
        } else {
          setItems(extractList(itemsRes));
        }

        if (usersRes?.isError) {
          setUsers([]);
          setUserLoadError(
            usersRes?.data?.message || "Failed to load users."
          );
        } else {
          setUsers(extractList(usersRes));
        }

        if (uomsRes && !uomsRes.isError) {
          const mappedUoms = extractList(uomsRes)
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
        console.error("Failed to load allocation modal data:", error);
        if (active) {
          setItemLoadError(error?.message || "Failed to load items.");
        }
      } finally {
        if (active) {
          setIsLoadingItems(false);
          setIsLoadingUsers(false);
        }
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedItem || (!isLotTracked && !isSerialTracked)) {
      return undefined;
    }

    let active = true;
    const loadAvailableIntakes = async () => {
      setIsLoadingIntakes(true);
      setIntakeLoadError("");
      try {
        const response = await itemIntakeService.getItemIntakes(
          selectedItem.itemNumber,
          "AVAILABLE"
        );
        if (response?.isError) {
          throw new Error(
            response?.data?.message || "Failed to load available item intakes."
          );
        }
        if (active) {
          setAvailableIntakes(extractList(response));
        }
      } catch (error) {
        console.error("Failed to load available item intakes:", error);
        if (active) {
          setAvailableIntakes([]);
          setIntakeLoadError(
            error?.response?.data?.message ||
              error?.message ||
              "Failed to load available item intakes."
          );
        }
      } finally {
        if (active) setIsLoadingIntakes(false);
      }
    };

    loadAvailableIntakes();
    return () => {
      active = false;
    };
  }, [selectedItem, isLotTracked, isSerialTracked]);

  const handleItemChange = (nextItemId) => {
    const nextItem = items.find((item) => String(item.id) === nextItemId);
    setItemId(nextItemId);
    setAvailableIntakes([]);
    setIntakeLoadError("");
    setLotNumbers([]);
    setSerialNumbers([]);
    setAllocationQuantity("");
    setConsumableQuantity("");
    setAllocationType(getAllocationTypeForItem(nextItem));
    setAllocationUnitOfMeasure(
      nextItem?.unitOfAllocation &&
        nextItem.unitOfAllocation !== nextItem.unitOfMeasure
        ? nextItem.unitOfAllocation
        : ""
    );
    if (nextItem?.unitOfMeasure) {
      setConsumableUnitOfMeasure(nextItem.unitOfMeasure);
    }
    setErrors({});
  };

  const handleSaveAllocation = useCallback(async () => {
    const nextErrors = {};
    const parsedItemId = Number(itemId);
    if (
      !String(itemId).trim() ||
      Number.isNaN(parsedItemId) ||
      parsedItemId <= 0
    ) {
      nextErrors.itemId = "Item is required";
    } else if (
      !allocatableItems.some((item) => String(item.id) === String(itemId))
    ) {
      nextErrors.itemId = "Select an allocated item with available stock.";
    }
    if (!userEmails.some((user) => user.email === assignedToEmail)) {
      nextErrors.assignedToEmail = "Assigned user email is required";
    }

    if (expectedAllocationType && allocationType !== expectedAllocationType) {
      nextErrors.allocationType =
        expectedAllocationType === "CHECKED_OUT"
          ? "Reusable items must use CHECKED_OUT."
          : "Consumable items must use ISSUED.";
    }

    let parsedConsumableQty = null;
    if (!itemNeedsAllocationUnit) {
      parsedConsumableQty = Number(consumableQuantity);
      if (
        !String(consumableQuantity).trim() ||
        Number.isNaN(parsedConsumableQty) ||
        parsedConsumableQty <= 0
      ) {
        nextErrors.consumableQuantity =
          "Consumable quantity must be greater than 0";
      }
    }

    const effectiveAllocationUom =
      itemAllocationUnit || allocationUnitOfMeasure.trim();
    let parsedAllocationQty = null;
    if (itemNeedsAllocationUnit) {
      parsedAllocationQty = Number(allocationQuantity);
      if (
        !String(allocationQuantity).trim() ||
        Number.isNaN(parsedAllocationQty) ||
        parsedAllocationQty <= 0
      ) {
        nextErrors.allocationQuantity = `Allocation quantity (${itemAllocationUnit}) is required for this item`;
      }
    }

    if (isLoadingIntakes && (isLotTracked || isSerialTracked)) {
      nextErrors.trackingNumbers =
        "Wait for available tracking numbers to load.";
    } else if (intakeLoadError && (isLotTracked || isSerialTracked)) {
      nextErrors.trackingNumbers =
        "Available tracking numbers could not be loaded.";
    } else if (isLotTracked && lotNumbers.length === 0) {
      nextErrors.lotNumbers = "Select at least one lot number.";
    } else if (isSerialTracked && serialNumbers.length === 0) {
      nextErrors.serialNumbers =
        "Select a serial number for each allocated unit.";
    }
    if (
      isSerialTracked &&
      !itemNeedsAllocationUnit &&
      parsedConsumableQty != null &&
      (!Number.isInteger(parsedConsumableQty) ||
        serialNumbers.length !== parsedConsumableQty)
    ) {
      nextErrors.serialNumbers =
        "Select exactly one serial number for each allocated unit.";
    }

    if (Object.keys(nextErrors).length > 0) {
      return setErrors(nextErrors);
    }

    const parsedWorkOrderId = String(workOrderId).trim()
      ? Number(workOrderId)
      : null;
    const trimmedNotes = notes.trim() || null;

    const payload = {
      itemId: parsedItemId,
      workOrderId: parsedWorkOrderId,
      assignedToEmail: assignedToEmail.trim() || null,
      issuedByEmail: issuedByEmail.trim() || null,
      allocationType,
      consumableQuantity: itemNeedsAllocationUnit ? null : parsedConsumableQty,
      consumableUnitOfMeasure: itemNeedsAllocationUnit
        ? null
        : consumableUnitOfMeasure,
      allocationQuantity: itemNeedsAllocationUnit ? parsedAllocationQty : null,
      allocationUnitOfMeasure: itemNeedsAllocationUnit
        ? effectiveAllocationUom
        : null,
      lotNumbers,
      serialNumbers,
      notes: trimmedNotes,
    };

    setIsSaving(true);
    try {
      const res = await allocationService.createAllocation(payload);

      if (res?.isError) {
        return setErrors({
          form: res?.data?.message || "Failed to save allocation",
        });
      }

      await handleSubmit?.();
      toggle();
    } catch (error) {
      setErrors({ form: error?.message || "An unexpected error occurred" });
    } finally {
      setIsSaving(false);
    }
  }, [
    itemId,
    workOrderId,
    assignedToEmail,
    issuedByEmail,
    allocationType,
    expectedAllocationType,
    consumableQuantity,
    consumableUnitOfMeasure,
    allocationQuantity,
    allocationUnitOfMeasure,
    itemAllocationUnit,
    itemNeedsAllocationUnit,
    allocatableItems,
    userEmails,
    isLoadingIntakes,
    intakeLoadError,
    isLotTracked,
    isSerialTracked,
    lotNumbers,
    serialNumbers,
    notes,
    handleSubmit,
    toggle,
  ]);

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block" }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{title}</h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={toggle}
              disabled={isSaving}
            />
          </div>

          <div className="modal-body">
            {errors?.form && (
              <div className="alert alert-danger" role="alert">
                {errors.form}
              </div>
            )}
            {itemLoadError && (
              <div className="alert alert-danger" role="alert">
                {itemLoadError}
              </div>
            )}
            {userLoadError && (
              <div className="alert alert-danger" role="alert">
                {userLoadError}
              </div>
            )}
            {intakeLoadError && (
              <div className="alert alert-danger" role="alert">
                {intakeLoadError}
              </div>
            )}

            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="allocationItemId" className="form-label">
                  Item <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationItemId"
                  className={`form-select ${errors?.itemId ? "is-invalid" : ""}`}
                  value={itemId}
                  disabled={isLoadingItems || isSaving}
                  required
                  onChange={(event) => handleItemChange(event.target.value)}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select an item"}
                  </option>
                  {allocatableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber} -{" "}
                      {item.unitOfAllocation &&
                      item.unitOfAllocation !== item.unitOfMeasure
                        ? `${item.allocationQuantity ?? 0} ${item.unitOfAllocation}`
                        : `${item.quantity} ${item.unitOfMeasure}`}
                      {item.consumptionMode
                        ? ` (${item.consumptionMode})`
                        : ""}
                      {item.description ? ` - ${item.description}` : ""}
                    </option>
                  ))}
                </select>
                {errors?.itemId && (
                  <div className="invalid-feedback">{errors.itemId}</div>
                )}
                {!isLoadingItems && allocatableItems.length === 0 && (
                  <div className="form-text">
                    No allocated items with available stock are available.
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label
                  htmlFor="allocationAssignedEmailId"
                  className="form-label"
                >
                  Assigned To Email <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationAssignedEmailId"
                  className={`form-select ${
                    errors?.assignedToEmail ? "is-invalid" : ""
                  }`}
                  required
                  value={assignedToEmail}
                  disabled={isLoadingUsers || isSaving}
                  onChange={(event) => {
                    setAssignedToEmail(event.target.value);
                    setErrors({});
                  }}
                >
                  <option value="">
                    {isLoadingUsers ? "Loading users..." : "Select a user"}
                  </option>
                  {userEmails.map((user) => (
                    <option key={user.id ?? user.email} value={user.email}>
                      {user.email}
                    </option>
                  ))}
                </select>
                {errors?.assignedToEmail && (
                  <div className="invalid-feedback">
                    {errors.assignedToEmail}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"allocationIssuedByEmailId"}
                  type={"email"}
                  label={"Issued By Email"}
                  placeholder={"Defaults to logged-in user"}
                  errors={errors?.issuedByEmail}
                  value={issuedByEmail}
                  setValue={setIssuedByEmail}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"allocationWorkOrderId"}
                  type={"number"}
                  label={"Work Order ID"}
                  placeholder={"Optional"}
                  errors={errors?.workOrderId}
                  value={workOrderId}
                  setValue={setWorkOrderId}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="allocationTypeId" className="form-label">
                  Allocation Type <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationTypeId"
                  className={`form-select ${errors?.allocationType ? "is-invalid" : ""}`}
                  value={allocationType}
                  disabled={Boolean(selectedItem) || isSaving}
                  onChange={(e) => {
                    setAllocationType(e.target.value);
                    setErrors({});
                  }}
                >
                  {ALLOCATION_CREATE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.allocationType ? (
                  <div className="invalid-feedback">
                    {errors.allocationType}
                  </div>
                ) : (
                  <div className="form-text">
                    {selectedItem
                      ? expectedAllocationType === "CHECKED_OUT"
                        ? "Reusable items are checked out (OPEN) until returned."
                        : "Consumable items are issued and closed automatically."
                      : "Automatically matched to the selected item's consumption mode."}
                  </div>
                )}
              </div>

              {!itemNeedsAllocationUnit && (
                <>
                  <div className="col-md-6">
                    <TextInput
                      id={"allocationConsumableQtyId"}
                      type={"number"}
                      step={"any"}
                      label={"Consumable Quantity"}
                      placeholder={"e.g. 2.5"}
                      errors={errors?.consumableQuantity}
                      required={true}
                      value={consumableQuantity}
                      setValue={setConsumableQuantity}
                      onFocus={() => setErrors({})}
                    />
                  </div>

                  <div className="col-md-6">
                    <label
                      htmlFor="allocationConsumableUomId"
                      className="form-label"
                    >
                      Consumable Unit of Measure{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <select
                      id="allocationConsumableUomId"
                      className={`form-select ${
                        errors?.consumableUnitOfMeasure ? "is-invalid" : ""
                      }`}
                      value={consumableUnitOfMeasure}
                      disabled={Boolean(selectedItem) || isSaving}
                      onChange={(e) => {
                        setConsumableUnitOfMeasure(e.target.value);
                        setErrors({});
                      }}
                    >
                      {effectiveUomOptions.map((uom) => (
                        <option key={uom.value} value={uom.value}>
                          {uom.label}
                        </option>
                      ))}
                    </select>
                    {errors?.consumableUnitOfMeasure && (
                      <div className="invalid-feedback">
                        {errors.consumableUnitOfMeasure}
                      </div>
                    )}
                  </div>
                </>
              )}

              {itemNeedsAllocationUnit && (
                <>
                  <div className="col-md-6">
                    <TextInput
                      id={"allocationQuantityId"}
                      type={"number"}
                      step={"any"}
                      label={"Allocation Quantity"}
                      placeholder={`Required (${itemAllocationUnit})`}
                      errors={errors?.allocationQuantity}
                      required={true}
                      value={allocationQuantity}
                      setValue={setAllocationQuantity}
                      onFocus={() => setErrors({})}
                    />
                  </div>

                  <div className="col-md-6">
                    <label
                      htmlFor="allocationUomId"
                      className="form-label"
                    >
                      Allocation Unit of Measure{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      id="allocationUomId"
                      type="text"
                      readOnly
                      disabled
                      className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                        errors?.allocationUnitOfMeasure ? "is-invalid" : ""
                      }`}
                      value={allocationUnitOfMeasure}
                    />
                    {errors?.allocationUnitOfMeasure && (
                      <div className="invalid-feedback">
                        {errors.allocationUnitOfMeasure}
                      </div>
                    )}
                  </div>
                </>
              )}

              {isLotTracked && (
                <div className="col-md-6">
                  <label
                    htmlFor="allocationLotNumbersId"
                    className="form-label"
                  >
                    Lot Number(s) <span className="text-danger">*</span>
                  </label>
                  <select
                    id="allocationLotNumbersId"
                    multiple
                    className={`form-select ${errors?.lotNumbers ? "is-invalid" : ""}`}
                    value={lotNumbers}
                    disabled={isLoadingIntakes || isSaving}
                    onChange={(event) => {
                      setLotNumbers(
                        Array.from(
                          event.target.selectedOptions,
                          (option) => option.value
                        )
                      );
                      setErrors({});
                    }}
                  >
                    {availableLotNumbers.map((lotNumber) => (
                      <option key={lotNumber} value={lotNumber}>
                        {lotNumber}
                      </option>
                    ))}
                  </select>
                  {errors?.lotNumbers && (
                    <div className="invalid-feedback">{errors.lotNumbers}</div>
                  )}
                  <div className="form-text">
                    Select only the lot numbers to issue from.
                  </div>
                </div>
              )}

              {isSerialTracked && (
                <div className="col-md-6">
                  <label
                    htmlFor="allocationSerialNumbersId"
                    className="form-label"
                  >
                    Serial Number(s) <span className="text-danger">*</span>
                  </label>
                  <select
                    id="allocationSerialNumbersId"
                    multiple
                    className={`form-select ${
                      errors?.serialNumbers ? "is-invalid" : ""
                    }`}
                    value={serialNumbers}
                    disabled={isLoadingIntakes || isSaving}
                    onChange={(event) => {
                      setSerialNumbers(
                        Array.from(
                          event.target.selectedOptions,
                          (option) => option.value
                        )
                      );
                      setErrors({});
                    }}
                  >
                    {availableSerialNumbers.map((serialNumber) => (
                      <option key={serialNumber} value={serialNumber}>
                        {serialNumber}
                      </option>
                    ))}
                  </select>
                  {errors?.serialNumbers && (
                    <div className="invalid-feedback">
                      {errors.serialNumbers}
                    </div>
                  )}
                  <div className="form-text">
                    Select exactly one serial number per allocated unit.
                  </div>
                </div>
              )}

              {errors?.trackingNumbers && (
                <div className="col-12">
                  <div className="text-danger">{errors.trackingNumbers}</div>
                </div>
              )}

              <div className="col-md-12">
                <label htmlFor="allocationNotesId" className="form-label">
                  Notes
                </label>
                <textarea
                  id="allocationNotesId"
                  rows="2"
                  maxLength="2000"
                  className={`form-control ${errors?.notes ? "is-invalid" : ""}`}
                  placeholder="Optional notes"
                  value={notes}
                  disabled={isSaving}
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
              onClick={handleSaveAllocation}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={toggle}
              disabled={isSaving}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AllocationEditModal = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <AllocationEditModalContent {...props} />;
};

export default AllocationEditModal;
