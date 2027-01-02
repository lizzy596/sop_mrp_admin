import { formatDateTime, formatPrice } from "./supplier.constants";

const displayValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== ""
    ? String(value)
    : "—";

const SupplierItemModal = ({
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
      aria-labelledby="supplierItemModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5
              className="modal-title d-flex align-items-center flex-wrap gap-2"
              id="supplierItemModalTitle"
            >
              <span>
                Supplier Item
                {data?.itemNumber ? `: ${data.itemNumber}` : ""}
              </span>
              <span
                className={`badge ${data?.isActive ? "bg-success" : "bg-secondary"}`}
              >
                {data?.isActive ? "Active" : "Inactive"}
              </span>
              {data?.isPreferred && (
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                  Preferred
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
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Supplier</label>
                <input
                  className="form-control"
                  value={
                    data?.supplierCode || data?.supplierName
                      ? `${data?.supplierCode ? `${data.supplierCode} — ` : ""}${data?.supplierName ?? ""}`
                      : data?.supplierId != null
                        ? `Supplier #${data.supplierId}`
                        : "—"
                  }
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

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Supplier Item #
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.supplierItemNumber)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Unit Price</label>
                <input
                  className="form-control"
                  value={formatPrice(data?.unitPrice, data?.currencyCode)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Price Updated At
                </label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.priceUpdatedAt)}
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
                <label className="form-label fw-semibold">Order Multiple</label>
                <input
                  className="form-control"
                  value={displayValue(data?.orderMultiple)}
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
                      : "Supplier default"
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
                Edit Supplier Item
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

export default SupplierItemModal;
