import React, { useEffect, useState } from "react";
import workOrderService from "./workOrder.service";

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

const WorkOrderEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [workOrderNumber, setWorkOrderNumber] = useState("");
  const [targetItemId, setTargetItemId] = useState("");
  const [status, setStatus] = useState("PLANNED");
  const [quantity, setQuantity] = useState(1);
  const [assignedTo, setAssignedTo] = useState("");
  const [dueBy, setDueBy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const record = data?.workOrder || data;
    if (isOpen && record) {
      setWorkOrderNumber(record.workOrderNumber || "");
      setTargetItemId(record.targetItemId ?? "");
      setStatus(record.status || "PLANNED");
      setQuantity(record.quantity ?? 1);
      setAssignedTo(record.assignedTo ?? "");
      setDueBy(toLocalInputValue(record.dueBy));
      setError("");
    } else if (!isOpen) {
      setError("");
      setSubmitting(false);
    }
  }, [data, isOpen]);

  const onSubmitForm = async (e) => {
    e.preventDefault();
    setError("");

    const record = data?.workOrder || data;
    const workOrderId = record?.id;
    if (!workOrderId) {
      setError("Missing work order ID.");
      return;
    }

    const parsedQuantity = Number(quantity);
    if (!parsedQuantity || parsedQuantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    const parsedAssignedTo =
      assignedTo === "" || assignedTo === null ? null : Number(assignedTo);
    if (parsedAssignedTo !== null && (!Number.isInteger(parsedAssignedTo) || parsedAssignedTo <= 0)) {
      setError("Assigned To must be a positive user ID.");
      return;
    }

    const payload = {
      assignedTo: parsedAssignedTo,
      status,
      quantity: parsedQuantity,
      dueBy: toIsoOffsetString(dueBy),
    };

    try {
      setSubmitting(true);
      await workOrderService.updateWorkOrder(workOrderId, payload);
      await handleSubmit?.();
      toggle?.();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update work order"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <form onSubmit={onSubmitForm}>
            <div className="modal-header">
              <h5 className="modal-title">
                {title || "Edit Work Order"}
                {workOrderNumber ? `: ${workOrderNumber}` : ""}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={toggle}
                disabled={submitting}
              ></button>
            </div>

            <div className="modal-body">
              {error && <div className="alert alert-danger">{error}</div>}

              <div className="row g-3">
                <div className="col-md-6">
                  <label htmlFor="woNumber" className="form-label">
                    Work Order Number
                  </label>
                  <input
                    type="text"
                    id="woNumber"
                    className="form-control"
                    value={workOrderNumber}
                    disabled
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="woTargetItemId" className="form-label">
                    Target Item ID
                  </label>
                  <input
                    type="text"
                    id="woTargetItemId"
                    className="form-control"
                    value={targetItemId}
                    disabled
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="woStatus" className="form-label">
                    Status
                  </label>
                  <select
                    id="woStatus"
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {WORK_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="woQuantity" className="form-label">
                    Quantity
                  </label>
                  <input
                    type="number"
                    id="woQuantity"
                    className="form-control"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="woAssignedTo" className="form-label">
                    Assigned To (User ID)
                  </label>
                  <input
                    type="number"
                    id="woAssignedTo"
                    className="form-control"
                    min={1}
                    placeholder="Unassigned"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="woDueBy" className="form-label">
                    Due By
                  </label>
                  <input
                    type="datetime-local"
                    id="woDueBy"
                    className="form-control"
                    value={dueBy}
                    onChange={(e) => setDueBy(e.target.value)}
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
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default WorkOrderEditModal;