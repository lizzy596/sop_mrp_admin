import { formatDate, formatDateTime, formatMoney } from "./purchase.constants";

const displayValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== ""
    ? String(value)
    : "—";

const PurchaseOrderItemModal = ({
  isOpen,
  toggle,
  data,
  canManage = false,
  onEdit,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchaseOrderItemModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="purchaseOrderItemModalTitle">
              Purchase Order Item
              {data?.poNumber ? `: ${data.poNumber}` : ""}
              {data?.lineNumber != null ? ` (Line #${data.lineNumber})` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>

          <div className="modal-body">
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label fw-semibold">Purchase Order</label>
                <input
                  className="form-control"
                  value={
                    data?.poNumber ||
                    (data?.purchaseOrderId != null
                      ? `PO #${data.purchaseOrderId}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-2">
                <label className="form-label fw-semibold">Line #</label>
                <input
                  className="form-control"
                  value={displayValue(data?.lineNumber)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Item</label>
                <input
                  className="form-control"
                  value={
                    data?.itemNumber ||
                    (data?.itemId != null ? `Item #${data.itemId}` : "—")
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Description</label>
                <input
                  className="form-control"
                  value={displayValue(data?.description)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Qty Ordered</label>
                <input
                  className="form-control"
                  value={`${displayValue(data?.quantityOrdered)} ${data?.unitOfMeasure ?? ""}`.trim()}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Unit Price</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.unitPrice, "", 6)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Discount</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.discountAmount, "", 2)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Tax Rate</label>
                <input
                  className="form-control"
                  value={data?.taxRate != null ? `${data.taxRate}%` : "0%"}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Line Total</label>
                <input
                  className="form-control fw-bold"
                  value={formatMoney(data?.lineTotal, "", 2)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Minimum Order Qty
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.minimumOrderQuantity)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Lead Time (Days)
                </label>
                <input
                  className="form-control"
                  value={
                    data?.leadTimeDays != null
                      ? `${data.leadTimeDays} days`
                      : "—"
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Requested Delivery
                </label>
                <input
                  className="form-control"
                  value={formatDate(data?.requestedDeliveryDate)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Expected Delivery
                </label>
                <input
                  className="form-control"
                  value={formatDate(data?.expectedDeliveryDate)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Work Order</label>
                <input
                  className="form-control"
                  value={
                    data?.workOrderNumber ||
                    (data?.workOrderId != null
                      ? `WO #${data.workOrderId}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Notes</label>
                <textarea
                  rows="2"
                  className="form-control"
                  value={displayValue(data?.notes)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Created At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.createdAt)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Updated At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.updatedAt)}
                  readOnly
                  disabled
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            {canManage && onEdit && data?.id != null && (
              <button
                type="button"
                className="btn btn-outline-secondary me-auto"
                onClick={() => {
                  toggle();
                  onEdit(data);
                }}
              >
                Edit Purchase Item
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={toggle}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PurchaseOrderItemModal;
