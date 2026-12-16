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

const WORK_ORDER_TYPES = ["BUILD", "REWORK", "KITTING", "REPAIR"];

const WORK_ORDER_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const toLocalInputValue = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toIsoOffsetString = (localValue) => {
  if (!localValue) return null;
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const WorkOrderEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [workOrderNumber, setWorkOrderNumber] = useState("");
  const [targetItemId, setTargetItemId] = useState("");
  const [workOrderType, setWorkOrderType] = useState("BUILD");
  const [priority, setPriority] = useState("NORMAL");
  const [status, setStatus] = useState("PLANNED");
  const [quantity, setQuantity] = useState(1);
  const [completedQuantity, setCompletedQuantity] = useState(0);
  const [scrapQuantity, setScrapQuantity] = useState(0);
  const [lotNumber, setLotNumber] = useState("");
  const [parentWorkOrderId, setParentWorkOrderId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueBy, setDueBy] = useState("");
  const [statusReason, setStatusReason] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const record = data?.workOrder || data;
    if (isOpen && record) {
      setWorkOrderNumber(record.workOrderNumber || "");
      setTargetItemId(record.targetItemId ?? "");
      setWorkOrderType(record.workOrderType || "BUILD");
      setPriority(record.priority || "NORMAL");
      setStatus(record.status || "PLANNED");
      setQuantity(record.quantity ?? 1);
      setCompletedQuantity(record.completedQuantity ?? 0);
      setScrapQuantity(record.scrapQuantity ?? 0);
      setLotNumber(record.lotNumber || "");
      setParentWorkOrderId(record.parentWorkOrderId ?? "");
      setAssignedTo(record.assignedTo ?? "");
      setDueBy(toLocalInputValue(record.dueBy));
      setStatusReason(record.statusReason || "");
      setNotes(record.notes || "");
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

    const parsedCompleted = Number(completedQuantity);
    if (Number.isNaN(parsedCompleted) || parsedCompleted < 0) {
      setError("Completed quantity cannot be negative.");
      return;
    }

    const parsedScrap = Number(scrapQuantity);
    if (Number.isNaN(parsedScrap) || parsedScrap < 0) {
      setError("Scrap quantity cannot be negative.");
      return;
    }

    const parsedAssignedTo =
      assignedTo === "" || assignedTo === null ? null : Number(assignedTo);
    if (
      parsedAssignedTo !== null &&
      (!Number.isInteger(parsedAssignedTo) || parsedAssignedTo <= 0)
    ) {
      setError("Assigned To must be a positive user ID.");
      return;
    }

    const parsedParentId =
      parentWorkOrderId === "" || parentWorkOrderId === null
        ? null
        : Number(parentWorkOrderId);
    if (
      parsedParentId !== null &&
      (!Number.isInteger(parsedParentId) || parsedParentId <= 0)
    ) {
      setError("Parent Work Order ID must be a positive number.");
      return;
    }

    const payload = {
      workOrderType,
      priority,
      status,
      quantity: parsedQuantity,
      completedQuantity: parsedCompleted,
      scrapQuantity: parsedScrap,
      lotNumber: lotNumber.trim() || null,
      parentWorkOrderId: parsedParentId,
      assignedTo: parsedAssignedTo,
      dueBy: toIsoOffsetString(dueBy),
      statusReason: statusReason.trim() || null,
      notes: notes.trim() || null,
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
                  <label htmlFor="woType" className="form-label">
                    Type
                  </label>
                  <select
                    id="woType"
                    className="form-select"
                    value={workOrderType}
                    onChange={(e) => setWorkOrderType(e.target.value)}
                  >
                    {WORK_ORDER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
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
                  <label htmlFor="woPriority" className="form-label">
                    Priority
                  </label>
                  <select
                    id="woPriority"
                    className="form-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {WORK_ORDER_PRIORITIES.map((pr) => (
                      <option key={pr} value={pr}>
                        {pr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="woQuantity" className="form-label">
                    Target Quantity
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
                  <label htmlFor="woCompletedQty" className="form-label">
                    Completed Quantity
                  </label>
                  <input
                    type="number"
                    id="woCompletedQty"
                    className="form-control"
                    min={0}
                    value={completedQuantity}
                    onChange={(e) => setCompletedQuantity(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="woScrapQty" className="form-label">
                    Scrap Quantity
                  </label>
                  <input
                    type="number"
                    id="woScrapQty"
                    className="form-control"
                    min={0}
                    value={scrapQuantity}
                    onChange={(e) => setScrapQuantity(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="woLotNumber" className="form-label">
                    Lot Number
                  </label>
                  <input
                    type="text"
                    id="woLotNumber"
                    className="form-control"
                    placeholder="e.g. LOT-WO-001"
                    value={lotNumber}
                    onChange={(e) => setLotNumber(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="woParentId" className="form-label">
                    Parent WO ID
                  </label>
                  <input
                    type="number"
                    id="woParentId"
                    className="form-control"
                    min={1}
                    placeholder="None"
                    value={parentWorkOrderId}
                    onChange={(e) => setParentWorkOrderId(e.target.value)}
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

                <div className="col-md-6">
                  <label htmlFor="woStatusReason" className="form-label">
                    Status Reason
                  </label>
                  <input
                    type="text"
                    id="woStatusReason"
                    className="form-control"
                    placeholder="Optional hold / cancel / rework reason"
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="woNotes" className="form-label">
                    Notes
                  </label>
                  <textarea
                    id="woNotes"
                    className="form-control"
                    rows="2"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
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