import React, { useEffect, useMemo, useState } from "react";

const WORK_ORDER_STATUSES = [
  "PLANNED",
  "RELEASED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const WORK_ORDER_TYPES = ["BUILD", "REWORK", "KITTING", "REPAIR"];

const WORK_ORDER_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const ALLOWED_TARGET_ITEM_TYPES = new Set(["FINAL", "COMPONENT"]);

const toDateInputValue = (value) => {
  if (!value) return "";

  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(String(value).trim());
  if (isoMatch) return isoMatch[1];

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )}`;
};

const toIsoDateString = (dateValue) => {
  if (!dateValue) return null;
  const trimmed = String(dateValue).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

const extractList = (source, keys) => {
  if (Array.isArray(source)) return source;
  for (const key of keys) {
    if (Array.isArray(source?.[key])) return source[key];
    if (Array.isArray(source?.[key]?.results)) return source[key].results;
    if (Array.isArray(source?.[key]?.content)) return source[key].content;
  }
  return [];
};

const buildInitialForm = (data, eligibleItems) => {
  const preselectedItemId =
    data?.targetItemId ??
    data?.workOrder?.targetItemId ??
    data?.workOrder?.itemId ??
    "";
  const matchedItem = eligibleItems.find(
    (item) => String(item.id) === String(preselectedItemId)
  );

  const assignedToVal = data?.assignedTo ?? data?.workOrder?.assignedTo;
  const parentIdVal =
    data?.parentWorkOrderId ?? data?.workOrder?.parentWorkOrderId;

  return {
    targetItemId: matchedItem ? String(matchedItem.id) : "",
    workOrderType:
      data?.workOrderType ?? data?.workOrder?.workOrderType ?? "BUILD",
    priority: data?.priority ?? data?.workOrder?.priority ?? "NORMAL",
    quantity: data?.quantity ?? 1,
    lotNumber: data?.lotNumber ?? data?.workOrder?.lotNumber ?? "",
    parentWorkOrderId:
      parentIdVal !== null && parentIdVal !== undefined && parentIdVal !== ""
        ? String(parentIdVal)
        : "",
    assignedTo:
      assignedToVal !== null &&
      assignedToVal !== undefined &&
      assignedToVal !== ""
        ? String(assignedToVal)
        : "",
    status: data?.status ?? data?.workOrder?.status ?? "PLANNED",
    dueBy: toDateInputValue(data?.dueBy ?? data?.workOrder?.dueBy),
    statusReason: data?.statusReason ?? data?.workOrder?.statusReason ?? "",
    notes: data?.notes ?? data?.workOrder?.notes ?? "",
  };
};

const CreateWorkOrderModal = ({
  isOpen,
  toggle,
  data,
  items = [],
  users = [],
  title = "Create Work Order",
  onSubmit,
  onCreated,
}) => {
  const eligibleItems = useMemo(() => {
    const rawItems = [
      ...extractList(items, ["items", "data"]),
      ...extractList(data, ["items", "eligibleItems"]),
    ];

    const dedupedById = new Map();
    for (const item of rawItems) {
      if (item?.id == null) continue;
      const itemType = String(item?.type ?? item?.itemType ?? "").toUpperCase();
      if (ALLOWED_TARGET_ITEM_TYPES.has(itemType)) {
        dedupedById.set(item.id, item);
      }
    }
    return Array.from(dedupedById.values());
  }, [items, data]);

  const userOptions = useMemo(() => {
    const rawUsers = [
      ...extractList(users, ["users", "data"]),
      ...extractList(data, ["users"]),
    ];

    const dedupedById = new Map();
    for (const user of rawUsers) {
      if (user?.id == null) continue;
      dedupedById.set(user.id, user);
    }
    return Array.from(dedupedById.values());
  }, [users, data]);

  const [form, setForm] = useState(() => buildInitialForm(data, eligibleItems));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(data, eligibleItems));
      setError(null);
    }
    // Intentionally re-initialize only when the modal opens or initial `data` changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, data]);

  const selectedItem = useMemo(
    () =>
      eligibleItems.find((item) => String(item.id) === String(form.targetItemId)) ||
      null,
    [eligibleItems, form.targetItemId]
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const targetItemId =
      form.targetItemId === "" ? null : Number(form.targetItemId);
    const quantity = form.quantity === "" ? null : Number(form.quantity);
    const assignedTo = form.assignedTo === "" ? null : Number(form.assignedTo);
    const parentWorkOrderId =
      form.parentWorkOrderId === "" ? null : Number(form.parentWorkOrderId);
    const trimmedLotNumber = form.lotNumber.trim();
    const trimmedStatusReason = form.statusReason.trim();
    const trimmedNotes = form.notes.trim();

    if (!targetItemId || targetItemId <= 0) {
      setError("Please select a valid target item.");
      return;
    }
    if (!quantity || quantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }
    if (
      parentWorkOrderId !== null &&
      (!Number.isInteger(parentWorkOrderId) || parentWorkOrderId <= 0)
    ) {
      setError("Parent Work Order ID must be a positive number.");
      return;
    }

    const payload = {
      targetItemId,
      workOrderType: form.workOrderType || "BUILD",
      priority: form.priority || "NORMAL",
      quantity,
      lotNumber: trimmedLotNumber.length > 0 ? trimmedLotNumber : null,
      parentWorkOrderId,
      assignedTo,
      status: form.status || "PLANNED",
      dueBy: toIsoDateString(form.dueBy),
      statusReason: trimmedStatusReason.length > 0 ? trimmedStatusReason : null,
      notes: trimmedNotes.length > 0 ? trimmedNotes : null,
    };

    if (!onSubmit) {
      toggle?.();
      return;
    }

    try {
      setSubmitting(true);
      const created = await onSubmit(payload);
      onCreated?.(created);
      toggle?.();
    } catch (err) {
      setError(err?.message || "Failed to create work order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title}
              {selectedItem?.itemNumber ? `: ${selectedItem.itemNumber}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
              disabled={submitting}
            />
          </div>

          <form onSubmit={handleFormSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label htmlFor="targetItemId" className="form-label">
                    Target Item
                  </label>
                  <select
                    className="form-select"
                    id="targetItemId"
                    name="targetItemId"
                    value={form.targetItemId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select target item...</option>
                    {eligibleItems.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.itemNumber}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label htmlFor="workOrderType" className="form-label">
                    Work Order Type
                  </label>
                  <select
                    className="form-select"
                    id="workOrderType"
                    name="workOrderType"
                    value={form.workOrderType}
                    onChange={handleChange}
                  >
                    {WORK_ORDER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="quantity" className="form-label">
                    Quantity
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    id="quantity"
                    name="quantity"
                    min={1}
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select
                    className="form-select"
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {WORK_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="priority" className="form-label">
                    Priority
                  </label>
                  <select
                    className="form-select"
                    id="priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    {WORK_ORDER_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="assignedTo" className="form-label">
                    Assigned To
                  </label>
                  <select
                    className="form-select"
                    id="assignedTo"
                    name="assignedTo"
                    value={form.assignedTo}
                    onChange={handleChange}
                  >
                    <option value="">Unassigned</option>
                    {userOptions.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="dueBy" className="form-label">
                    Due By
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="dueBy"
                    name="dueBy"
                    value={form.dueBy}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="lotNumber" className="form-label">
                    Lot Number
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="lotNumber"
                    name="lotNumber"
                    value={form.lotNumber}
                    onChange={handleChange}
                    placeholder="Optional lot #"
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="parentWorkOrderId" className="form-label">
                    Parent WO ID
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    id="parentWorkOrderId"
                    name="parentWorkOrderId"
                    value={form.parentWorkOrderId}
                    onChange={handleChange}
                    placeholder="Optional parent work order ID"
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="statusReason" className="form-label">
                    Status Reason
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="statusReason"
                    name="statusReason"
                    value={form.statusReason}
                    onChange={handleChange}
                    placeholder="Optional initial status reason..."
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="notes" className="form-label">
                    Notes
                  </label>
                  <textarea
                    className="form-control"
                    id="notes"
                    name="notes"
                    rows="3"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Optional work order notes..."
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Creating..." : "Create Work Order"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateWorkOrderModal;