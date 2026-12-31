const STATUS_BADGE = {
  PENDING_APPROVAL: "bg-warning text-dark",
  POSTED: "bg-success",
  REJECTED: "bg-danger",
  CANCELLED: "bg-secondary",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const formatDate = (value) => {
  if (!value) return "—";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${month}-${day}-${year}`;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

const formatDelta = (value, uom) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  const formatted = Number.isFinite(num)
    ? `${num > 0 ? "+" : ""}${num}`
    : String(value);
  return uom ? `${formatted} ${uom}` : formatted;
};

const resolveUser = (id, userLookup) => {
  if (id == null) return "—";
  return userLookup[id] || `User #${id}`;
};

const InventoryAdjustmentModal = ({
  isOpen,
  toggle,
  data,
  userLookup = {},
  currentUserId = null,
  canManage = false,
  isBusy = false,
  onApprove,
  onReject,
  onCancel,
}) => {
  if (!isOpen) return null;

  const lines = Array.isArray(data?.items) ? data.items : [];
  const isPending = data?.status === "PENDING_APPROVAL";
  const isSelfCreated =
    currentUserId != null &&
    data?.createdByUserId != null &&
    Number(currentUserId) === Number(data.createdByUserId);
  const statusBadge = STATUS_BADGE[data?.status] || "bg-secondary";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventoryAdjustmentModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="inventoryAdjustmentModalTitle">
              Inventory Adjustment{" "}
              {data?.adjustmentNumber ? `: ${data.adjustmentNumber}` : ""}
              {data?.status && (
                <span className={`badge ms-2 ${statusBadge}`}>
                  {data.status}
                </span>
              )}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>

          <div className="modal-body">
            <div className="row g-3 mb-4">
              <div className="col-md-3">
                <label className="form-label fw-semibold">Adjustment #</label>
                <input
                  className="form-control"
                  value={data?.adjustmentNumber ?? "—"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Transaction Type
                </label>
                <input
                  className="form-control"
                  value={data?.transactionTypeCode ?? "—"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Reason Code</label>
                <input
                  className="form-control"
                  value={data?.reasonCode ?? "—"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Adjustment Date
                </label>
                <input
                  className="form-control"
                  value={formatDate(data?.adjustmentDate)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Created By</label>
                <input
                  className="form-control"
                  value={resolveUser(data?.createdByUserId, userLookup)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Approved By</label>
                <input
                  className="form-control"
                  value={resolveUser(data?.approvedByUserId, userLookup)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Rejected By</label>
                <input
                  className="form-control"
                  value={resolveUser(data?.rejectedByUserId, userLookup)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Created At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.createdAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Posted At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.postedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Rejected At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.rejectedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Cancelled At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.cancelledAt)}
                  readOnly
                  disabled
                />
              </div>

              {data?.reasonNotes && (
                <div className="col-12">
                  <label className="form-label fw-semibold">Reason Notes</label>
                  <textarea
                    rows="2"
                    className="form-control"
                    value={data.reasonNotes}
                    readOnly
                    disabled
                  />
                </div>
              )}

              {data?.rejectionNotes && (
                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Rejection Notes
                  </label>
                  <textarea
                    rows="2"
                    className="form-control"
                    value={data.rejectionNotes}
                    readOnly
                    disabled
                  />
                </div>
              )}

              {data?.notes && (
                <div className="col-12">
                  <label className="form-label fw-semibold">Notes</label>
                  <textarea
                    rows="2"
                    className="form-control"
                    value={data.notes}
                    readOnly
                    disabled
                  />
                </div>
              )}
            </div>

            <h6 className="mb-2">Adjustment Line Items ({lines.length})</h6>
            {lines.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-sm table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Item</th>
                      <th>Target</th>
                      <th>Prev Qty</th>
                      <th>Adj Qty</th>
                      <th>New Qty</th>
                      <th>Alloc Delta</th>
                      <th>Lot / Serial / Expiry</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, index) => {
                      const adjNum = Number(line?.adjustmentQty);
                      const deltaClass =
                        Number.isFinite(adjNum) && adjNum > 0
                          ? "text-success fw-semibold"
                          : Number.isFinite(adjNum) && adjNum < 0
                            ? "text-danger fw-semibold"
                            : "";

                      return (
                        <tr key={line?.id ?? index}>
                          <td className="fw-medium">
                            {line?.itemNumber || `Item #${line?.itemId}`}
                          </td>
                          <td>
                            {line?.allocationId != null ? (
                              <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                                Allocation #{line.allocationId}
                              </span>
                            ) : line?.itemIntakeId != null ? (
                              <span className="badge bg-light text-dark border">
                                Intake #{line.itemIntakeId}
                              </span>
                            ) : (
                              <span className="badge bg-success-subtle text-success border border-success-subtle">
                                New Intake
                              </span>
                            )}
                          </td>
                          <td>
                            {line?.previousQty != null
                              ? `${line.previousQty} ${line.unitOfMeasure ?? ""}`
                              : "—"}
                          </td>
                          <td className={deltaClass}>
                            {formatDelta(
                              line?.adjustmentQty,
                              line?.unitOfMeasure
                            )}
                          </td>
                          <td>
                            {line?.newQty != null
                              ? `${line.newQty} ${line.unitOfMeasure ?? ""}`
                              : "—"}
                          </td>
                          <td>
                            {line?.allocationAdjustmentQty != null
                              ? formatDelta(
                                  line.allocationAdjustmentQty,
                                  line.allocationUnitOfMeasure
                                )
                              : "—"}
                          </td>
                          <td>
                            <div className="d-flex flex-wrap gap-1">
                              {line?.lotNumber && (
                                <span className="badge bg-light text-dark border">
                                  Lot: {line.lotNumber}
                                  {line?.sectionNumber != null
                                    ? ` (Sec ${line.sectionNumber})`
                                    : ""}
                                </span>
                              )}
                              {line?.serialNumber && (
                                <span className="badge bg-light text-dark border">
                                  SN: {line.serialNumber}
                                </span>
                              )}
                              {line?.expirationDate && (
                                <span className="badge bg-light text-dark border">
                                  Exp: {formatDate(line.expirationDate)}
                                </span>
                              )}
                              {!line?.lotNumber &&
                                !line?.serialNumber &&
                                !line?.expirationDate &&
                                "—"}
                            </div>
                          </td>
                          <td>{line?.notes || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted mb-0">No line items recorded.</p>
            )}
          </div>

          <div className="modal-footer">
            {canManage && isPending && (
              <div className="me-auto d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={isBusy || isSelfCreated}
                  title={
                    isSelfCreated
                      ? "Creator cannot approve their own adjustment"
                      : "Approve and post adjustment"
                  }
                  onClick={() => onApprove?.(data)}
                >
                  Approve &amp; Post
                </button>
                <button
                  type="button"
                  className="btn btn-outline-warning"
                  disabled={isBusy}
                  onClick={() => onReject?.(data)}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={isBusy}
                  onClick={() => onCancel?.(data)}
                >
                  Cancel Adjustment
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={toggle}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryAdjustmentModal;
