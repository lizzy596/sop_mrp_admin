import { useEffect } from "react";

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success",
  ISSUED: "bg-primary",
  RELEASED: "bg-secondary",
  CONSUMED: "bg-info text-dark",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

const WorkOrderReservationModal = ({
  isOpen,
  toggle,
  data,
  title = "Work Order Reservation",
  workOrderLookup = {},
  itemLookup = {},
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        toggle?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, toggle]);

  if (!isOpen) return null;

  const workOrderLabel =
    data?.workOrderNumber ??
    (data?.workOrderId != null
      ? workOrderLookup[data.workOrderId] ?? `WO #${data.workOrderId}`
      : "—");

  const itemLabel =
    data?.itemNumber ??
    (data?.itemId != null
      ? itemLookup[data.itemId] ?? `Item #${data.itemId}`
      : "—");

  const badgeClass = STATUS_BADGE_CLASSES[data?.status] ?? "bg-light text-dark";

  return (
    <>
      <div className="modal-backdrop fade show" onClick={toggle} />
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workOrderReservationModalTitle"
        onClick={toggle}
      >
        <div
          className="modal-dialog modal-lg modal-dialog-centered"
          role="document"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="workOrderReservationModalTitle">
                {title}
              </h5>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={toggle}
              />
            </div>

            <div className="modal-body">
              {!data ? (
                <p className="text-muted mb-0">No reservation selected.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered table-sm mb-0">
                    <tbody>
                      <tr>
                        <th style={{ width: "35%" }}>ID</th>
                        <td>{data.id ?? "—"}</td>
                      </tr>
                      <tr>
                        <th>Work Order</th>
                        <td>{workOrderLabel}</td>
                      </tr>
                      <tr>
                        <th>Item</th>
                        <td>{itemLabel}</td>
                      </tr>
                      <tr>
                        <th>Reserved Qty</th>
                        <td>
                          {data.reservedQty != null
                            ? Number(data.reservedQty).toString()
                            : "0"}
                        </td>
                      </tr>
                      <tr>
                        <th>Status</th>
                        <td>
                          <span className={`badge rounded-pill ${badgeClass}`}>
                            {data.status ?? "UNKNOWN"}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <th>Created At</th>
                        <td>{formatDateTime(data.createdAt)}</td>
                      </tr>
                      <tr>
                        <th>Updated At</th>
                        <td>{formatDateTime(data.updatedAt)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default WorkOrderReservationModal;
