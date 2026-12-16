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

const UNIT_OF_MEASURE_OPTIONS = [
  "EA",
  "PCS",
  "SET",
  "BOX",
  "CASE",
  "PACK",
  "ROLL",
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

const hasValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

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

const formatQuantity = (value) => {
  if (!hasValue(value)) return "—";
  return value;
};

const buildInitialState = (data) => {
  const workOrder = data?.workOrder ?? data ?? {};
  const rawReconciliations = Array.isArray(data?.reconciliations)
    ? data.reconciliations
    : Array.isArray(workOrder?.reconciliations)
      ? workOrder.reconciliations
      : [];

  return {
    workOrderType: workOrder?.workOrderType ?? "BUILD",
    priority: workOrder?.priority ?? "NORMAL",
    assignedTo: hasValue(workOrder?.assignedTo)
      ? String(workOrder.assignedTo)
      : "",
    quantity: hasValue(workOrder?.quantity) ? String(workOrder.quantity) : "1",
    completedQuantity: hasValue(workOrder?.completedQuantity)
      ? String(workOrder.completedQuantity)
      : "0",
    scrapQuantity: hasValue(workOrder?.scrapQuantity)
      ? String(workOrder.scrapQuantity)
      : "0",
    lotNumber: workOrder?.lotNumber ?? "",
    parentWorkOrderId: hasValue(workOrder?.parentWorkOrderId)
      ? String(workOrder.parentWorkOrderId)
      : "",
    dueBy: toDateInputValue(workOrder?.dueBy),
    status: workOrder?.status ?? "PLANNED",
    statusReason: workOrder?.statusReason ?? "",
    notes: workOrder?.notes ?? "",
    reconciliations: rawReconciliations.map((rec, index) => {
      const initialQty = hasValue(rec?.actualQuantityUsed)
        ? rec.actualQuantityUsed
        : hasValue(rec?.expectedQuantity)
          ? rec.expectedQuantity
          : "";

      return {
        key:
          rec?.id != null
            ? `id-${rec.id}`
            : `comp-${rec?.componentItemId ?? index}`,
        reconciliationId: rec?.id ?? null,
        componentItemId: rec?.componentItemId ?? null,
        componentItemNumber:
          rec?.componentItemNumber ??
          (rec?.componentItemId != null
            ? `Item #${rec.componentItemId}`
            : "—"),
        componentUom: rec?.componentUom ?? "EA",
        expectedQuantity: rec?.expectedQuantity,
        actualQuantityUsed: initialQty !== "" ? String(initialQty) : "",
        notes: rec?.notes ?? "",
      };
    }),
  };
};

const EditWorkOrderModal = ({
  isOpen,
  toggle,
  data,
  users = [],
  title = "Edit Work Order",
  onSubmit,
  handleSubmit,
  onUpdated,
}) => {
  const workOrder = data?.workOrder ?? data ?? {};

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

  const [form, setForm] = useState(() => buildInitialState(data));
  const [showMaterials, setShowMaterials] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(data));
      setShowMaterials(true);
      setError(null);
    }
  }, [isOpen, data]);

  // Prevent background page scrolling while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleReconciliationChange = (index, field, value) => {
    setForm((prev) => {
      const nextReconciliations = prev.reconciliations.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, reconciliations: nextReconciliations };
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const parsedQuantity = Number(form.quantity);
    if (!parsedQuantity || !Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    const parsedCompleted = Number(form.completedQuantity);
    if (Number.isNaN(parsedCompleted) || parsedCompleted < 0) {
      setError("Completed quantity cannot be negative.");
      return;
    }

    const parsedScrap = Number(form.scrapQuantity);
    if (Number.isNaN(parsedScrap) || parsedScrap < 0) {
      setError("Scrap quantity cannot be negative.");
      return;
    }

    const assignedTo = form.assignedTo === "" ? null : Number(form.assignedTo);
    const parentWorkOrderId =
      form.parentWorkOrderId === "" ? null : Number(form.parentWorkOrderId);
    if (
      parentWorkOrderId !== null &&
      (!Number.isInteger(parentWorkOrderId) || parentWorkOrderId <= 0)
    ) {
      setError("Parent Work Order ID must be a positive number.");
      return;
    }

    const trimmedLotNumber = form.lotNumber.trim();
    const trimmedStatusReason = form.statusReason.trim();
    const trimmedNotes = form.notes.trim();

    const reconciliationUpdates = [];
    for (const rec of form.reconciliations) {
      const rawQty = String(rec.actualQuantityUsed ?? "").trim();
      const effectiveQtyStr =
        rawQty !== ""
          ? rawQty
          : hasValue(rec.expectedQuantity)
            ? String(rec.expectedQuantity).trim()
            : "";

      if (effectiveQtyStr === "") {
        setError(`Quantity used is required for ${rec.componentItemNumber}.`);
        return;
      }

      const numQty = Number(effectiveQtyStr);
      if (Number.isNaN(numQty) || numQty < 0) {
        setError(
          `Actual quantity used for ${rec.componentItemNumber} must be 0 or greater.`
        );
        return;
      }

      const trimmedRecNotes = String(rec.notes ?? "").trim();

      reconciliationUpdates.push({
        reconciliationId: rec.reconciliationId,
        componentItemId: rec.componentItemId,
        componentUom: rec.componentUom || "EA",
        actualQuantityUsed: numQty,
        notes: trimmedRecNotes.length > 0 ? trimmedRecNotes : null,
      });
    }

    const payload = {
      workOrderType: form.workOrderType || "BUILD",
      priority: form.priority || "NORMAL",
      assignedTo,
      quantity: parsedQuantity,
      completedQuantity: parsedCompleted,
      scrapQuantity: parsedScrap,
      lotNumber: trimmedLotNumber.length > 0 ? trimmedLotNumber : null,
      parentWorkOrderId,
      status: form.status || "PLANNED",
      dueBy: toIsoDateString(form.dueBy),
      statusReason: trimmedStatusReason.length > 0 ? trimmedStatusReason : null,
      notes: trimmedNotes.length > 0 ? trimmedNotes : null,
      reconciliations: reconciliationUpdates,
    };

    const submitHandler = onSubmit || handleSubmit;
    if (!submitHandler) {
      toggle?.();
      return;
    }

    try {
      setSubmitting(true);
      const updated = await submitHandler(workOrder?.id, payload);
      onUpdated?.(updated);
      toggle?.();
    } catch (err) {
      setError(err?.message || "Failed to update work order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      style={{
        display: "block",
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        overflowY: "auto",
      }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable my-3 my-sm-4">
        <div
          className="modal-content d-flex flex-column"
          style={{ maxHeight: "calc(100vh - 2rem)" }}
        >
          <div className="modal-header flex-shrink-0">
            <h5 className="modal-title">
              {title}
              {workOrder?.workOrderNumber ? `: ${workOrder.workOrderNumber}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
              disabled={submitting}
            />
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="d-flex flex-column flex-grow-1 overflow-hidden"
          >
            <div
              className="modal-body flex-grow-1"
              style={{
                overflowY: "auto",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Work Order #</label>
                  <input
                    type="text"
                    className="form-control"
                    value={workOrder?.workOrderNumber ?? "—"}
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Target Item</label>
                  <input
                    type="text"
                    className="form-control"
                    value={
                      workOrder?.targetItemNumber ??
                      (workOrder?.targetItemId != null
                        ? `Item #${workOrder.targetItemId}`
                        : "—")
                    }
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="workOrderType" className="form-label fw-semibold">
                    Work Order Type
                  </label>
                  <select
                    className="form-select"
                    id="workOrderType"
                    name="workOrderType"
                    value={form.workOrderType}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="status" className="form-label fw-semibold">
                    Status
                  </label>
                  <select
                    className="form-select"
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="priority" className="form-label fw-semibold">
                    Priority
                  </label>
                  <select
                    className="form-select"
                    id="priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="assignedTo" className="form-label fw-semibold">
                    Assigned To
                  </label>
                  <select
                    className="form-select"
                    id="assignedTo"
                    name="assignedTo"
                    value={form.assignedTo}
                    onChange={handleFieldChange}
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
                  <label htmlFor="quantity" className="form-label fw-semibold">
                    Target Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    id="quantity"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleFieldChange}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="completedQuantity"
                    className="form-label fw-semibold"
                  >
                    Completed Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    id="completedQuantity"
                    name="completedQuantity"
                    value={form.completedQuantity}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="scrapQuantity"
                    className="form-label fw-semibold"
                  >
                    Scrap Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    id="scrapQuantity"
                    name="scrapQuantity"
                    value={form.scrapQuantity}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="lotNumber" className="form-label fw-semibold">
                    Lot Number
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="lotNumber"
                    name="lotNumber"
                    value={form.lotNumber}
                    onChange={handleFieldChange}
                    placeholder="e.g. LOT-WO-202612"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="parentWorkOrderId"
                    className="form-label fw-semibold"
                  >
                    Parent WO ID
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    id="parentWorkOrderId"
                    name="parentWorkOrderId"
                    value={form.parentWorkOrderId}
                    onChange={handleFieldChange}
                    placeholder="None"
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="dueBy" className="form-label fw-semibold">
                    Due By
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="dueBy"
                    name="dueBy"
                    value={form.dueBy}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="statusReason" className="form-label fw-semibold">
                    Status Reason
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="statusReason"
                    name="statusReason"
                    value={form.statusReason}
                    onChange={handleFieldChange}
                    placeholder="Optional reason for status, hold, or rework..."
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="notes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    className="form-control"
                    id="notes"
                    name="notes"
                    rows="2"
                    value={form.notes}
                    onChange={handleFieldChange}
                    placeholder="Optional work order notes..."
                  />
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between mt-4 mb-3">
                <h6 className="mb-0">Work Order Reconciliations (Materials)</h6>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setShowMaterials((prev) => !prev)}
                >
                  {showMaterials ? "Hide Materials" : "See Materials"}
                </button>
              </div>

              {showMaterials && (
                <>
                  {form.reconciliations.length > 0 ? (
                    <div className="table-responsive">
                      <table className="table table-sm table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Component Item</th>
                            <th style={{ width: "110px" }}>UOM</th>
                            <th>Qty Needed</th>
                            <th style={{ width: "150px" }}>Qty Used</th>
                            <th>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {form.reconciliations.map((rec, index) => (
                            <tr key={rec.key}>
                              <td className="fw-medium">
                                {rec.componentItemNumber}
                              </td>
                              <td>
                                <select
                                  className="form-select form-select-sm"
                                  value={rec.componentUom}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "componentUom",
                                      e.target.value
                                    )
                                  }
                                >
                                  {UNIT_OF_MEASURE_OPTIONS.map((uom) => (
                                    <option key={uom} value={uom}>
                                      {uom}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>{formatQuantity(rec.expectedQuantity)}</td>
                              <td>
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  className="form-control form-control-sm"
                                  value={rec.actualQuantityUsed}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "actualQuantityUsed",
                                      e.target.value
                                    )
                                  }
                                  placeholder={
                                    hasValue(rec.expectedQuantity)
                                      ? String(rec.expectedQuantity)
                                      : "0"
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={rec.notes}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "notes",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Notes..."
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      No reconciliation materials found for this work order.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="modal-footer flex-shrink-0">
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
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditWorkOrderModal;