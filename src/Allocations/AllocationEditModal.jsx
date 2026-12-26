import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import authService from "../Auth/auth.service";
import allocationService from "./allocation.service";
import itemService from "../Item/item.service";
import userService from "../User/user.service";
import {
  UNIT_OF_MEASURE_OPTIONS,
  DEFAULT_UNIT_OF_MEASURE,
} from "../Item/item.constants";

const MOVEMENT_TYPE_OPTIONS = [
  { value: "ISSUED", label: "Issue" },
  { value: "CHECKED_OUT", label: "Checked out" },
];

const ALLOCATION_STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "CONSUMED", label: "Consumed" },
  { value: "RETURNED", label: "Returned" },
  { value: "SCRAPPED", label: "Scrapped" },
];

const ACCOUNTING_PAIR_ERROR =
  "Accounting quantity and accounting unit of measure are required.";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const AllocationEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [itemLoadError, setItemLoadError] = useState("");
  const [userLoadError, setUserLoadError] = useState("");
  const [itemId, setItemId] = useState("");
  const [intakeId, setIntakeId] = useState("");
  const [workOrderId, setWorkOrderId] = useState("");
  const [assignedToEmail, setAssignedToEmail] = useState("");
  const [issuedByEmail, setIssuedByEmail] = useState("");
  const [movementType, setMovementType] = useState("ISSUED");
  const [consumableQuantity, setConsumableQuantity] = useState("");
  const [consumableUnitOfMeasure, setConsumableUnitOfMeasure] = useState(
    DEFAULT_UNIT_OF_MEASURE
  );
  const [accountingQuantity, setAccountingQuantity] = useState("");
  const [accountingUnitOfMeasure, setAccountingUnitOfMeasure] = useState("");
  const [status, setStatus] = useState("OPEN");
  const [notes, setNotes] = useState("");

  const isEditing = Boolean(data?.id);

  const selectedItem = useMemo(
    () => items.find((item) => String(item?.id) === String(itemId)) || null,
    [items, itemId]
  );

  const itemAccountingUnit = useMemo(
    () => (selectedItem ? selectedItem?.unitOfAccounting || "" : ""),
    [selectedItem]
  );

  const allocatableItems = useMemo(
    () =>
      items.filter(
        (item) =>
          Number(item?.quantity) > 0 && Boolean(item?.unitOfAccounting)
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
    setIntakeId("");
    setWorkOrderId("");
    setAssignedToEmail("");
    setIssuedByEmail(authService.userValue?.email || "");
    setMovementType("ISSUED");
    setConsumableQuantity("");
    setConsumableUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setAccountingQuantity("");
    setAccountingUnitOfMeasure("");
    setStatus("OPEN");
    setNotes("");
    setErrors({});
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
    if (data) {
      setItemId(data?.itemId != null ? String(data.itemId) : "");
      setIntakeId(data?.intakeId != null ? String(data.intakeId) : "");
      setWorkOrderId(data?.workOrderId != null ? String(data.workOrderId) : "");
      setAssignedToEmail(data?.assignedToEmail || "");
      setIssuedByEmail(data?.issuedByEmail || authService.userValue?.email || "");
      setMovementType(data?.movementType || "ISSUED");
      setConsumableQuantity(
        data?.consumableQuantity != null ? String(data.consumableQuantity) : ""
      );
      setConsumableUnitOfMeasure(
        data?.consumableUnitOfMeasure || DEFAULT_UNIT_OF_MEASURE
      );
      setAccountingQuantity(
        data?.accountingQuantity != null ? String(data.accountingQuantity) : ""
      );
      setAccountingUnitOfMeasure(data?.accountingUnitOfMeasure || "");
      setStatus(data?.status || "OPEN");
      setNotes(data?.notes || "");
    } else {
      resetForm();
    }
    setErrors({});
  }, [data, isOpen, resetForm]);

  useEffect(() => {
    if (!selectedItem) return;

    if (selectedItem?.unitOfMeasure && !isEditing) {
      setConsumableUnitOfMeasure(selectedItem.unitOfMeasure);
    }

    if (itemAccountingUnit) {
      setAccountingUnitOfMeasure(itemAccountingUnit);
    } else if (!isEditing) {
      setAccountingUnitOfMeasure("");
      setAccountingQuantity("");
    }
  }, [selectedItem, itemAccountingUnit, isEditing]);

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSaveAllocation = useCallback(async () => {
    const nextErrors = {};

    const parsedConsumableQty = Number(consumableQuantity);
    if (
      isEditing &&
      (!String(consumableQuantity).trim() ||
        Number.isNaN(parsedConsumableQty) ||
        parsedConsumableQty <= 0)
    ) {
      nextErrors.consumableQuantity = "Consumable quantity must be greater than 0";
    }

    if (!isEditing) {
      const parsedItemId = Number(itemId);
      if (!String(itemId).trim() || Number.isNaN(parsedItemId) || parsedItemId <= 0) {
        nextErrors.itemId = "Item ID is required";
      } else if (
        !allocatableItems.some((item) => String(item.id) === String(itemId))
      ) {
        nextErrors.itemId =
          "Select an item with available stock and an accounting unit of measure.";
      }
      if (!userEmails.some((user) => user.email === assignedToEmail)) {
        nextErrors.assignedToEmail = "Assigned user email is required";
      }
    }

    const effectiveAccountingUom = itemAccountingUnit || accountingUnitOfMeasure.trim();
    const hasAccountingQty = String(accountingQuantity).trim() !== "";
    const hasAccountingUom = Boolean(effectiveAccountingUom);
    let parsedAccountingQty = null;

    if (!isEditing && !hasAccountingUom) {
      nextErrors.accountingUnitOfMeasure =
        "The selected item must have an accounting unit of measure.";
    }
    if ((!isEditing || itemAccountingUnit) && !hasAccountingQty) {
      nextErrors.accountingQuantity = itemAccountingUnit
        ? `Accounting quantity (${itemAccountingUnit}) is required for this item`
        : ACCOUNTING_PAIR_ERROR;
    } else if (isEditing && hasAccountingQty !== hasAccountingUom) {
      nextErrors.accountingQuantity = ACCOUNTING_PAIR_ERROR;
      nextErrors.accountingUnitOfMeasure = ACCOUNTING_PAIR_ERROR;
    }
    if (hasAccountingQty) {
      parsedAccountingQty = Number(accountingQuantity);
      if (Number.isNaN(parsedAccountingQty) || parsedAccountingQty <= 0) {
        nextErrors.accountingQuantity = "Accounting quantity must be greater than 0";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      return setErrors(nextErrors);
    }

    const parsedIntakeId = String(intakeId).trim() ? Number(intakeId) : null;
    const parsedWorkOrderId = String(workOrderId).trim() ? Number(workOrderId) : null;
    const trimmedNotes = notes.trim() || null;

    const basePayload = {
      intakeId: parsedIntakeId,
      workOrderId: parsedWorkOrderId,
      assignedToEmail: assignedToEmail.trim() || null,
      movementType,
      consumableQuantity: isEditing ? parsedConsumableQty : null,
      consumableUnitOfMeasure: isEditing ? consumableUnitOfMeasure : null,
      accountingQuantity: hasAccountingQty ? parsedAccountingQty : null,
      accountingUnitOfMeasure: hasAccountingQty ? effectiveAccountingUom : null,
      status,
      notes: trimmedNotes,
    };

    const payload = isEditing
      ? basePayload
      : {
          itemId: Number(itemId),
          issuedByEmail: issuedByEmail.trim() || null,
          ...basePayload,
        };

    try {
      const res = isEditing
        ? await allocationService.updateAllocation(data.id, payload)
        : await allocationService.createAllocation(payload);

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
    isEditing,
    data,
    itemId,
    intakeId,
    workOrderId,
    assignedToEmail,
    issuedByEmail,
    movementType,
    consumableQuantity,
    consumableUnitOfMeasure,
    accountingQuantity,
    accountingUnitOfMeasure,
    itemAccountingUnit,
    allocatableItems,
    userEmails,
    status,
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
              {title} {data?.id ? `#${data.id}` : ""}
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

            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="allocationItemId" className="form-label">
                  Item <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationItemId"
                  className={`form-select ${errors?.itemId ? "is-invalid" : ""}`}
                  value={itemId}
                  disabled={isEditing || isLoadingItems}
                  required={!isEditing}
                  onChange={(event) => {
                    const nextItemId = event.target.value;
                    const nextItem = items.find(
                      (item) => String(item.id) === nextItemId
                    );
                    setItemId(nextItemId);
                    setAccountingUnitOfMeasure(nextItem?.unitOfAccounting || "");
                    setAccountingQuantity("");
                    setErrors({});
                  }}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select an item"}
                  </option>
                  {allocatableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber} - {item.quantity} {item.unitOfMeasure}
                      {item.description ? ` - ${item.description}` : ""}
                    </option>
                  ))}
                  {isEditing &&
                    selectedItem &&
                    !allocatableItems.some(
                      (item) => String(item.id) === String(selectedItem.id)
                    ) && (
                      <option value={selectedItem.id}>
                        {selectedItem.itemNumber} - existing allocation
                      </option>
                    )}
                </select>
                {errors?.itemId && (
                  <div className="invalid-feedback">{errors.itemId}</div>
                )}
                {!isEditing && !isLoadingItems && allocatableItems.length === 0 && (
                  <div className="form-text">
                    No items with available stock and an accounting unit are available.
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
                  required={!isEditing}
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
                  {isEditing &&
                    assignedToEmail &&
                    !userEmails.some((user) => user.email === assignedToEmail) && (
                      <option value={assignedToEmail}>{assignedToEmail}</option>
                    )}
                </select>
                {errors?.assignedToEmail && (
                  <div className="invalid-feedback">{errors.assignedToEmail}</div>
                )}
              </div>

              {!isEditing && (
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
              )}

              <div className="col-md-6">
                <TextInput
                  id={"allocationIntakeId"}
                  type={"number"}
                  label={"Intake ID"}
                  placeholder={"Optional"}
                  errors={errors?.intakeId}
                  value={intakeId}
                  setValue={setIntakeId}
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
                <label htmlFor="allocationMovementTypeId" className="form-label">
                  Movement Type <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationMovementTypeId"
                  className={`form-select ${errors?.movementType ? "is-invalid" : ""}`}
                  value={movementType}
                  onChange={(e) => {
                    setMovementType(e.target.value);
                    setErrors({});
                  }}
                >
                  {MOVEMENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {isEditing &&
                    movementType &&
                    !MOVEMENT_TYPE_OPTIONS.some(
                      (option) => option.value === movementType
                    ) && (
                      <option value={movementType}>{movementType}</option>
                    )}
                </select>
                {errors?.movementType && (
                  <div className="invalid-feedback">{errors.movementType}</div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="allocationStatusId" className="form-label">
                  Status <span className="text-danger">*</span>
                </label>
                <select
                  id="allocationStatusId"
                  className={`form-select ${errors?.status ? "is-invalid" : ""}`}
                  value={status}
                  disabled={!isEditing}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setErrors({});
                  }}
                >
                  {(isEditing
                    ? ALLOCATION_STATUS_OPTIONS
                    : ALLOCATION_STATUS_OPTIONS.slice(0, 1)
                  ).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.status && (
                  <div className="invalid-feedback">{errors.status}</div>
                )}
              </div>

              {isEditing && (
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

              <div className="col-md-6">
                <TextInput
                  id={"allocationAccountingQtyId"}
                  type={"number"}
                  step={"any"}
                  label={
                    itemAccountingUnit || !isEditing
                      ? "Accounting Quantity *"
                      : "Accounting Quantity"
                  }
                  placeholder={
                    itemAccountingUnit
                      ? `Required (${itemAccountingUnit})`
                      : isEditing
                        ? "Optional"
                        : "Enter accounting quantity"
                  }
                  errors={errors?.accountingQuantity}
                  required={!isEditing || Boolean(itemAccountingUnit)}
                  value={accountingQuantity}
                  setValue={setAccountingQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="allocationAccountingUomId" className="form-label">
                  Accounting Unit of Measure{" "}
                  {!isEditing && <span className="text-danger">*</span>}
                </label>
                {!isEditing || itemAccountingUnit ? (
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
                ) : (
                  <select
                    id="allocationAccountingUomId"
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
                    {UNIT_OF_MEASURE_OPTIONS.map((uom) => (
                      <option key={uom.value} value={uom.value}>
                        {uom.label}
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