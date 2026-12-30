import { useState } from "react";

const pad2 = (num) => String(num).padStart(2, "0");

const formatDueDate = (value) => {
  if (!value) return "—";

  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (isoDateMatch) {
    const [, year, month, day] = isoDateMatch;
    return `${month}-${day}-${year.slice(-2)}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const day = pad2(date.getUTCDate());
  const month = pad2(date.getUTCMonth() + 1);
  const year = String(date.getUTCFullYear()).slice(-2);
  return `${month}-${day}-${year}`;
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatQuantity = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return value;
};

const getTrackingNumbersForReconciliation = (rec) => {
  const fromArray = (arr, fallback) => {
    if (Array.isArray(arr) && arr.length > 0) {
      return arr
        .map((v) => String(v ?? "").trim())
        .filter((v) => v.length > 0);
    }
    if (
      fallback !== null &&
      fallback !== undefined &&
      String(fallback).trim() !== ""
    ) {
      return String(fallback)
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v.length > 0);
    }
    return [];
  };

  const serials = fromArray(rec?.serialNumbers, rec?.serialNumber);
  const lots = fromArray(rec?.lotNumbers, rec?.lotNumber);
  return { serials, lots };
};

const WorkOrderModal = ({
  isOpen,
  toggle,
  data,
  title = "Work Order Details",
}) => {
  const [showMaterials, setShowMaterials] = useState(true);

  const workOrder = data?.workOrder ?? data ?? {};
  const reconciliations = Array.isArray(data?.reconciliations)
    ? data.reconciliations
    : Array.isArray(workOrder?.reconciliations)
      ? workOrder.reconciliations
      : [];
  const trackingNumbers = Array.isArray(data?.trackingNumbers)
    ? data.trackingNumbers
    : [];

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      aria-hidden={!isOpen}
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title}
              {workOrder?.workOrderNumber
                ? `: ${workOrder.workOrderNumber}`
                : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={toggle}
            ></button>
          </div>

          <div className="modal-body">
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
                <label className="form-label fw-semibold">Type</label>
                <input
                  type="text"
                  className="form-control"
                  value={workOrder?.workOrderType ?? "BUILD"}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Status</label>
                <input
                  type="text"
                  className="form-control"
                  value={workOrder?.status ?? "—"}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Priority</label>
                <input
                  type="text"
                  className="form-control"
                  value={workOrder?.priority ?? "NORMAL"}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-3">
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

              <div className="col-md-3">
                <label className="form-label fw-semibold">BOM Revision</label>
                <input
                  type="text"
                  className="form-control"
                  value={
                    workOrder?.bomRevisionId != null
                      ? `#${workOrder.bomRevisionId}`
                      : "—"
                  }
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Open Issues</label>
                <input
                  type="text"
                  className="form-control"
                  value={workOrder?.issues ?? 0}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Target Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={formatQuantity(workOrder?.quantity)}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Completed Qty</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatQuantity(workOrder?.completedQuantity ?? 0)}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Scrapped Qty</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatQuantity(workOrder?.scrappedQuantity ?? 0)}
                  disabled
                  readOnly
                />
              </div>

              {workOrder?.scrappedNotes?.trim()?.length > 0 && (
                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Scrapped Notes
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={workOrder.scrappedNotes}
                    disabled
                    readOnly
                  />
                </div>
              )}

              <div className="col-md-4">
                <label className="form-label fw-semibold">Assigned To</label>
                <input
                  type="text"
                  className="form-control"
                  value={workOrder?.assignedToEmail ?? "Unassigned"}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Created By</label>
                <input
                  type="text"
                  className="form-control"
                  value={
                    workOrder?.createdByEmail ??
                    (workOrder?.createdBy != null
                      ? `User #${workOrder.createdBy}`
                      : "—")
                  }
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Due By</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatDueDate(workOrder?.dueBy)}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Started At</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatDateTime(workOrder?.startedAt)}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Completed At</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatDateTime(workOrder?.completedAt)}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Cancelled At</label>
                <input
                  type="text"
                  className="form-control"
                  value={formatDateTime(workOrder?.cancelledAt)}
                  disabled
                  readOnly
                />
              </div>

              {workOrder?.cancelledByEmail && (
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Cancelled By</label>
                  <input
                    type="text"
                    className="form-control"
                    value={workOrder.cancelledByEmail}
                    disabled
                    readOnly
                  />
                </div>
              )}

              {workOrder?.notes?.trim()?.length > 0 && (
                <div className="col-12">
                  <label className="form-label fw-semibold">Notes</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={workOrder.notes}
                    disabled
                    readOnly
                  />
                </div>
              )}
            </div>

            {trackingNumbers.length > 0 && (
              <section className="mb-4" aria-label="Product tracking numbers">
                <h6>Product Lot / Serial Numbers</h6>
                <p className="text-muted">
                  Use these assigned identifiers to label the finished product.
                </p>
                <ul className="list-group">
                  {trackingNumbers.map((tracking, index) => (
                    <li
                      className="list-group-item d-flex justify-content-between"
                      key={`${tracking.trackingType}-${tracking.sequenceNumber ?? index}`}
                    >
                      <span>{tracking.trackingType}</span>
                      <strong>{tracking.trackingNumber}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            )}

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
                {reconciliations.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Component Item</th>
                          <th>UOM</th>
                          <th>Qty Needed</th>
                          <th>Qty Used</th>
                          <th>Scrapped</th>
                          <th>Variance Reason</th>
                          <th>Source Allocation</th>
                          <th>Lot / Serial Numbers</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reconciliations.map((rec, index) => {
                          const { serials, lots } =
                            getTrackingNumbersForReconciliation(rec);
                          const hasTracking =
                            serials.length > 0 || lots.length > 0;
                          const scrappedQty = Number(rec?.scrappedQuantity ?? 0);

                          return (
                            <tr
                              key={
                                rec?.id ??
                                `${rec?.componentItemId ?? "comp"}-${index}`
                              }
                            >
                              <td>
                                <div className="d-flex align-items-center gap-1 flex-wrap">
                                  <span>
                                    {rec?.componentItemNumber ??
                                      (rec?.componentItemId != null
                                        ? `Item #${rec.componentItemId}`
                                        : "—")}
                                  </span>
                                  {rec?.isAllocated && (
                                    <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                                      Allocated
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td>{rec?.componentUom ?? "EA"}</td>
                              <td>{formatQuantity(rec?.expectedQuantity)}</td>
                              <td>
                                {rec?.actualQuantityUsed !== null &&
                                rec?.actualQuantityUsed !== undefined &&
                                rec?.actualQuantityUsed !== ""
                                  ? rec.actualQuantityUsed
                                  : "Not entered"}
                              </td>
                              <td>
                                {scrappedQty > 0 ? (
                                  <div>
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                                      {rec.scrappedQuantity}
                                    </span>
                                    {rec?.scrappedNotes && (
                                      <small className="text-muted d-block mt-1">
                                        {rec.scrappedNotes}
                                      </small>
                                    )}
                                  </div>
                                ) : (
                                  "0"
                                )}
                              </td>
                              <td>
                                {rec?.varianceReasonCode ? (
                                  <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                                    {rec.varianceReasonCode}
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td>
                                {rec?.sourceAllocationId != null
                                  ? `#${rec.sourceAllocationId}`
                                  : "—"}
                              </td>
                              <td>
                                {hasTracking ? (
                                  <div className="d-flex flex-wrap gap-1">
                                    {lots.map((lot) => (
                                      <span
                                        key={`lot-${lot}`}
                                        className="badge bg-light text-dark border"
                                      >
                                        Lot: {lot}
                                      </span>
                                    ))}
                                    {serials.map((serial) => (
                                      <span
                                        key={`sn-${serial}`}
                                        className="badge bg-light text-dark border"
                                      >
                                        SN: {serial}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td>{rec?.notes || "—"}</td>
                            </tr>
                          );
                        })}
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

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => toggle()}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkOrderModal;
