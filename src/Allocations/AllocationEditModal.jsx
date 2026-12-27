import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import authService from "../Auth/auth.service";
import allocationService from "./allocation.service";
import itemService from "../Item/item.service";
import itemIntakeService from "../ItemIntake/itemIntake.service";
import userService from "../User/user.service";
import {
  UNIT_OF_MEASURE_OPTIONS,
  DEFAULT_UNIT_OF_MEASURE,
} from "../Item/item.constants";

const ALLOCATION_TYPE_OPTIONS = [
  { value: "ISSUED", label: "Issue" },
  { value: "CHECKED_OUT", label: "Checked out" },
];

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const AllocationEditModal = ({ isOpen, toggle, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [availableIntakes, setAvailableIntakes] = useState([]);
  const [isLoadingIntakes, setIsLoadingIntakes] = useState(false);
  const [itemLoadError, setItemLoadError] = useState("");
  const [userLoadError, setUserLoadError] = useState("");
  const [intakeLoadError, setIntakeLoadError] = useState("");
  const [itemId, setItemId] = useState("");
  const [workOrderId, setWorkOrderId] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [issuedByEmail, setIssuedByEmail] = useState("");
  const [allocationType, setAllocationType] = useState("ISSUED");
  const [consumableQuantity, setConsumableQuantity] = useState("");
  const [consumableUnitOfMeasure, setConsumableUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [accountingQuantity, setAccountingQuantity] = useState("");
  const [accountingUnitOfMeasure, setAccountingUnitOfMeasure] = useState("");
  const [lotNumbers, setLotNumbers] = useState([]);
  const [serialNumbers, setSerialNumbers] = useState([]);
  const [notes, setNotes] = useState("");

  const selectedItem = useMemo(
    () => items.find((item) => String(item?.id) === String(itemId)) || null,
    [items, itemId]
  );

  const itemAccountingUnit = useMemo(
    () => (selectedItem ? selectedItem?.unitOfAccounting || "" : ""),
    [selectedItem]
  );
  const itemNeedsAccounting = Boolean(
    itemAccountingUnit &&
      itemAccountingUnit !== selectedItem?.unitOfMeasure
  );
  const isLotTracked = selectedItem?.trackedBy === "LOT";
  const isSerialTracked = selectedItem?.trackedBy === "SERIAL";
  const availableLotNumbers = useMemo(
    () =>
      [...new Set(availableIntakes.map((intake) => intake?.lotNumber).filter(Boolean))],
    [availableIntakes]
  );
  const availableSerialNumbers = useMemo(
    () =>
      [...new Set(availableIntakes.map((intake) => intake?.serialNumber).filter(Boolean))],
    [availableIntakes]
  );

  const allocatableItems = useMemo(
    () =>
      items.filter(
        (item) => Number(item?.quantity) > 0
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

  const resetForm = useCallback(() => {
    setItemId("");
    setWorkOrderId("");
    setAssignedToEmail("");
    setIssuedByEmail(authService.userValue?.email || "");
    setAllocationType("ISSUED");
    setConsumableQuantity("");
    setConsumableUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setAccountingQuantity("");
    setAccountingUnitOfMeasure("");
    setLotNumbers([]);
    setSerialNumbers([]);
    setNotes("");
    setErrors({});
    setAvailableIntakes([]);
    setIntakeLoadError("");
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    const loadItems = async () => {
      setIsLoadingItems(true);
      setItemLoadError("");
      try {
        const res = await itemService.getAllItems({ page: 1, limit: 1000 });
        if (res?.isError) {
          throw new Error(res?.data?.message || "Failed to load items.");
        }
        if (active) {
          setItems(extractList(res));
        }
      } catch (error) {
        console.error("Failed to load items:", error);
        if (active) {
          setItems([]);
          setItemLoadError(error?.message || "Failed to load items.");
        }
      } finally {
        if (active) setIsLoadingItems(false);
      }
    };

    loadItems();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    let active = true;
    const loadUsers = async () => {
      setIsLoadingUsers(true);
      setUserLoadError("");
      try {
        const res = await userService.getAllUsers({ page: 1, limit: 1000 });
        if (res?.isError) {
          throw new Error(res?.data?.message || "Failed to load users.");
        }
        if (active) setUsers(extractList(res));
      } catch (error) {
        console.error("Failed to load users for allocations:", error);
        if (active) {
          setUsers([]);
          setUserLoadError(error?.message || "Failed to load users.");
        }
      } finally {
        if (active) setIsLoadingUsers(false);
      }
    };
    loadUsers();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  useEffect(() => {
    if (!selectedItem) return;

    if (selectedItem?.unitOfMeasure) {
      setConsumableUnitOfMeasure(selectedItem.unitOfMeasure);
    }

    setAccountingUnitOfMeasure(itemNeedsAccounting ? itemAccountingUnit : "");
    if (!itemNeedsAccounting) {
      setAccountingQuantity("");
    }
  }, [selectedItem, itemAccountingUnit, itemNeedsAccounting]);

  useEffect(() => {
    if (!selectedItem || (!isLotTracked && !isSerialTracked)) {
      setAvailableIntakes([]);
      setIntakeLoadError("");
      setIsLoadingIntakes(false);
      return undefined;
    }

    let active = true;
    const loadAvailableIntakes = async () => {
      setIsLoadingIntakes(true);
      setIntakeLoadError("");
      setAvailableIntakes([]);
      setLotNumbers([]);
      setSerialNumbers([]);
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

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSaveAllocation = useCallback(async () => {
    const nextErrors = {};
    const parsedItemId = Number(itemId);
    if (!String(itemId).trim() || Number.isNaN(parsedItemId) || parsedItemId <= 0) {
      nextErrors.itemId = "Item ID is required";
    } else if (!allocatableItems.some((item) => String(item.id) === String(itemId))) {
      nextErrors.itemId = "Select an item with available stock.";
    }
    if (!userEmails.some((user) => user.email === assignedToEmail)) {
      nextErrors.assignedToEmail = "Assigned user email is required";
    }

    let parsedConsumableQty = null;
    if (!itemNeedsAccounting) {
      parsedConsumableQty = Number(consumableQuantity);
      if (
        !String(consumableQuantity).trim() ||
        Number.isNaN(parsedConsumableQty) ||
        parsedConsumableQty <= 0
      ) {
        nextErrors.consumableQuantity = "Consumable quantity must be greater than 0";
      }
    }

    const effectiveAccountingUom = itemAccountingUnit || accountingUnitOfMeasure.trim();
    let parsedAccountingQty = null;
    if (itemNeedsAccounting) {
      parsedAccountingQty = Number(accountingQuantity);
      if (
        !String(accountingQuantity).trim() ||
        Number.isNaN(parsedAccountingQty) ||
        parsedAccountingQty <= 0
      ) {
        nextErrors.accountingQuantity =
          `Accounting quantity (${itemAccountingUnit}) is required for this item`;
      }
    }

    if (isLoadingIntakes && (isLotTracked || isSerialTracked)) {
      nextErrors.trackingNumbers = "Wait for available tracking numbers to load.";
    } else if (intakeLoadError && (isLotTracked || isSerialTracked)) {
      nextErrors.trackingNumbers = "Available tracking numbers could not be loaded.";
    } else if (isLotTracked && lotNumbers.length === 0) {
      nextErrors.lotNumbers = "Select at least one lot number.";
    } else if (isSerialTracked && serialNumbers.length === 0) {
      nextErrors.serialNumbers = "Select a serial number for each allocated unit.";
    }
    if (
      isSerialTracked &&
      !itemNeedsAccounting &&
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

    const parsedWorkOrderId = String(workOrderId).trim() ? Number(workOrderId) : null;
    const trimmedNotes = notes.trim() || null;

    const payload = {
      itemId: parsedItemId,
      workOrderId: parsedWorkOrderId,
      assignedToEmail: assignedToEmail.trim() || null,
      issuedByEmail: issuedByEmail.trim() || null,
      allocationType,
      consumableQuantity: itemNeedsAccounting ? null : parsedConsumableQty,
      consumableUnitOfMeasure: itemNeedsAccounting ? null : consumableUnitOfMeasure,
      accountingQuantity: itemNeedsAccounting ? parsedAccountingQty : null,
      accountingUnitOfMeasure: itemNeedsAccounting ? effectiveAccountingUom : null,
      lotNumbers,
      serialNumbers,
      notes: trimmedNotes,
    };

    try {
      const res = await allocationService.createAllocation(payload);

      if (res?.isError) {
        return setErrors({
          form: res?.data?.message || "Failed to save allocation",
        });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      setErrors({ form: error?.message || "An unexpected error occurred" });
    }
  }, [
    itemId,
    workOrderId,
    assignedToEmail,
    issuedByEmail,
    allocationType,
    consumableQuantity,
    consumableUnitOfMeasure,
    accountingQuantity,
    accountingUnitOfMeasure,
    itemAccountingUnit,
    itemNeedsAccounting,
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
    closeModal,
  ]);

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
              {title}
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={closeModal}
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
                  disabled={isLoadingItems}
                  required
                  onChange={(event) => {
                    const nextItemId = event.target.value;
                    const nextItem = items.find(
                      (item) => String(item.id) === nextItemId
                    );
                    setItemId(nextItemId);
                    setAccountingUnitOfMeasure(
                      nextItem?.unitOfAccounting &&
                        nextItem.unitOfAccounting !== nextItem.unitOfMeasure
                        ? nextItem.unitOfAccounting
                        : ""
                    );
                    setAccountingQuantity("");
                    setConsumableQuantity("");
                    if (nextItem?.unitOfMeasure) {
                      setConsumableUnitOfMeasure(nextItem.unitOfMeasure);
                    }
                    setErrors({});
                  }}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select an item"}
                  </option>
                  {allocatableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber} -{" "}
                      {item.unitOfAccounting &&
                      item.unitOfAccounting !== item.unitOfMeasure
                        ? `${item.accountingQuantity ?? 0} ${item.unitOfAccounting}`
                        : `${item.quantity} ${item.unitOfMeasure}`}
                      {item.description ? ` - ${item.description}` : ""}
                    </option>
                  ))}
                </select>
                {errors?.itemId && (
                  <div className="invalid-feedback">{errors.itemId}</div>
                )}
                {!isLoadingItems && allocatableItems.length === 0 && (
                  <div className="form-text">
                    No items with available stock are available.
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="allocationAssignedEmailId" className="form-label">
                  Assigned To Email <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationAssignedEmailId"
                  className={`form-select ${
                    errors?.assignedToEmail ? "is-invalid" : ""
                  }`}
                  required
                  value={assignedToEmail}
                  disabled={isLoadingUsers}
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
                  <div className="invalid-feedback">{errors.assignedToEmail}</div>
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
                  onChange={(e) => {
                    setAllocationType(e.target.value);
                    setErrors({});
                  }}
                >
                  {ALLOCATION_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.allocationType && (
                  <div className="invalid-feedback">{errors.allocationType}</div>
                )}
              </div>

              {!itemNeedsAccounting && (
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
                    <label htmlFor="allocationConsumableUomId" className="form-label">
                      Consumable Unit of Measure <span className="text-danger">*</span>
                    </label>
                    <select
                      id="allocationConsumableUomId"
                      className={`form-select ${
                        errors?.consumableUnitOfMeasure ? "is-invalid" : ""
                      }`}
                      value={consumableUnitOfMeasure}
                      onChange={(e) => {
                        setConsumableUnitOfMeasure(e.target.value);
                        setErrors({});
                      }}
                    >
                      {UNIT_OF_MEASURE_OPTIONS.map((uom) => (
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

              {itemNeedsAccounting && (
                <>
                  <div className="col-md-6">
                    <TextInput
                      id={"allocationAccountingQtyId"}
                      type={"number"}
                      step={"any"}
                      label={"Accounting Quantity *"}
                      placeholder={`Required (${itemAccountingUnit})`}
                      errors={errors?.accountingQuantity}
                      required={true}
                      value={accountingQuantity}
                      setValue={setAccountingQuantity}
                      onFocus={() => setErrors({})}
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="allocationAccountingUomId" className="form-label">
                      Accounting Unit of Measure <span className="text-danger">*</span>
                    </label>
                    <input
                      id="allocationAccountingUomId"
                      type="text"
                      readOnly
                      disabled
                      className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                        errors?.accountingUnitOfMeasure ? "is-invalid" : ""
                      }`}
                      value={accountingUnitOfMeasure}
                    />
                    {errors?.accountingUnitOfMeasure && (
                      <div className="invalid-feedback">
                        {errors.accountingUnitOfMeasure}
                      </div>
                    )}
                  </div>
                </>
              )}

              {isLotTracked && (
                <div className="col-md-6">
                  <label htmlFor="allocationLotNumbersId" className="form-label">
                    Lot Number(s) <span className="text-danger">*</span>
                  </label>
                  <select
                    id="allocationLotNumbersId"
                    multiple
                    className={`form-select ${errors?.lotNumbers ? "is-invalid" : ""}`}
                    value={lotNumbers}
                    disabled={isLoadingIntakes}
                    onChange={(event) => {
                      setLotNumbers(
                        Array.from(event.target.selectedOptions, (option) => option.value)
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
                  <label htmlFor="allocationSerialNumbersId" className="form-label">
                    Serial Number(s) <span className="text-danger">*</span>
                  </label>
                  <select
                    id="allocationSerialNumbersId"
                    multiple
                    className={`form-select ${
                      errors?.serialNumbers ? "is-invalid" : ""
                    }`}
                    value={serialNumbers}
                    disabled={isLoadingIntakes}
                    onChange={(event) => {
                      setSerialNumbers(
                        Array.from(event.target.selectedOptions, (option) => option.value)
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
                    <div className="invalid-feedback">{errors.serialNumbers}</div>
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
                  className={`form-control ${errors?.notes ? "is-invalid" : ""}`}
                  placeholder="Optional notes"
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
              onClick={handleSaveAllocation}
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

export default AllocationEditModal;