import React, { useEffect, useState } from "react";

const WORK_ORDER_STATUSES = [
  "PLANNED",
  "RELEASED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const toLocalInputValue = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const toIsoOffsetString = (localValue) => {
  if (!localValue) return null;
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const buildInitialForm = (data) => ({
  workOrderNumber: data?.workOrder?.workOrderNumber ?? "",
  targetItemId:
    data?.targetItemId ??
    data?.workOrder?.targetItemId ??
    data?.workOrder?.itemId ??
    "",
  quantity: data?.quantity ?? 1,
  assignedTo: data?.assignedTo ?? data?.workOrder?.assignedTo ?? "",
  status: data?.status ?? data?.workOrder?.status ?? "PLANNED",
  dueBy: toLocalInputValue(data?.dueBy ?? data?.workOrder?.dueBy),
});

const CreateWorkOrderModal = ({
  isOpen,
  toggle,
  data,
  title = "Create Work Order",
  onSubmit,
  onCreated,
}) => {
  const [form, setForm] = useState(() => buildInitialForm(data));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(data));
      setError(null);
    }
  }, [isOpen, data]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const payload = {
      workOrderNumber: form.workOrderNumber.trim(),
      targetItemId: form.targetItemId === "" ? null : Number(form.targetItemId),
      quantity: form.quantity === "" ? null : Number(form.quantity),
      assignedTo: form.assignedTo === "" ? null : Number(form.assignedTo),
      status: form.status || "PLANNED",
      dueBy: toIsoOffsetString(form.dueBy),
    };

    if (!payload.workOrderNumber) {
      setError("Work order number is required.");
      return;
    }
    if (!payload.targetItemId || payload.targetItemId <= 0) {
      setError("Target item ID must be a positive number.");
      return;
    }
    if (!payload.quantity || payload.quantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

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
              {data?.workOrder?.productNumber ? `: ${data.workOrder.productNumber}` : ""}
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
                  <label htmlFor="workOrderNumber" className="form-label">
                    Work Order Number
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="workOrderNumber"
                    name="workOrderNumber"
                    maxLength={64}
                    value={form.workOrderNumber}
                    onChange={handleChange}
                    placeholder="e.g. WO-2026-001"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="targetItemId" className="form-label">
                    Target Item ID
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    id="targetItemId"
                    name="targetItemId"
                    min={1}
                    value={form.targetItemId}
                    onChange={handleChange}
                    placeholder="e.g. 1"
                    required
                  />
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
                  <label htmlFor="assignedTo" className="form-label">
                    Assigned To (User ID)
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    id="assignedTo"
                    name="assignedTo"
                    min={1}
                    value={form.assignedTo}
                    onChange={handleChange}
                    placeholder="Optional"
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="dueBy" className="form-label">
                    Due By
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    id="dueBy"
                    name="dueBy"
                    value={form.dueBy}
                    onChange={handleChange}
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="inputDescription" className="form-label">
                    BOM Description
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="inputDescription"
                    value={data?.workOrder?.productDescription || ""}
                    placeholder="No description provided"
                    disabled
                  />
                </div>
              </div>

              <hr />

              {/* Mapped BOM Items */}
              <h6 className="mb-3">Associated Items</h6>
              {data?.items && data.items.length > 0 ? (
                data.items.map((item) => (
                  <WorkOrderItem key={item.id} data={item} />
                ))
              ) : (
                <p className="text-muted mb-0">No items found for this BOM.</p>
              )}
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