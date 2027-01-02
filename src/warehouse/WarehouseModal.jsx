import {
  WAREHOUSE_STATUS_BADGE,
  WAREHOUSE_TYPE_BADGE,
  formatDateTime,
} from "./warehouse.constants";

const displayValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== ""
    ? String(value)
    : "—";

const formatTaxRate = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return `${value}%`;
};

const WarehouseModal = ({
  isOpen,
  toggle,
  data,
  canManage = false,
  onEdit,
}) => {
  if (!isOpen) return null;

  const statusBadge = WAREHOUSE_STATUS_BADGE[data?.status] || "bg-secondary";
  const typeBadge = WAREHOUSE_TYPE_BADGE[data?.warehouseType] || "bg-secondary";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="warehouseModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5
              className="modal-title d-flex align-items-center flex-wrap gap-2"
              id="warehouseModalTitle"
            >
              <span>Warehouse{data?.name ? `: ${data.name}` : ""}</span>
              {data?.status && (
                <span className={`badge ${statusBadge}`}>{data.status}</span>
              )}
              {data?.warehouseType && (
                <span className={`badge ${typeBadge}`}>
                  {data.warehouseType}
                </span>
              )}
              {data?.isDefault && (
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                  Default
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
            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              General &amp; Operations
            </h6>
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <label className="form-label fw-semibold">Name</label>
                <input
                  className="form-control"
                  value={displayValue(data?.name)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Warehouse Type</label>
                <input
                  className="form-control"
                  value={displayValue(data?.warehouseType)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Status</label>
                <input
                  className="form-control"
                  value={displayValue(data?.status)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-2">
                <label className="form-label fw-semibold">Default</label>
                <input
                  className="form-control"
                  value={data?.isDefault ? "Yes" : "No"}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Receiving Enabled
                </label>
                <input
                  className="form-control"
                  value={data?.isReceivingEnabled ? "Yes" : "No"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Shipping Enabled
                </label>
                <input
                  className="form-control"
                  value={data?.isShippingEnabled ? "Yes" : "No"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Tax Jurisdiction Code
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.taxJurisdictionCode)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Default Tax Rate
                </label>
                <input
                  className="form-control"
                  value={formatTaxRate(data?.defaultTaxRate)}
                  readOnly
                  disabled
                />
              </div>
            </div>

            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Address &amp; Coordinates
            </h6>
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label className="form-label fw-semibold">Address Line 1</label>
                <input
                  className="form-control"
                  value={displayValue(data?.addressLine1)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Address Line 2</label>
                <input
                  className="form-control"
                  value={displayValue(data?.addressLine2)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">City</label>
                <input
                  className="form-control"
                  value={displayValue(data?.city)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  State / Province
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.stateProvince)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Postal Code</label>
                <input
                  className="form-control"
                  value={displayValue(data?.postalCode)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Country Code</label>
                <input
                  className="form-control"
                  value={displayValue(data?.countryCode)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Latitude</label>
                <input
                  className="form-control"
                  value={displayValue(data?.latitude)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Longitude</label>
                <input
                  className="form-control"
                  value={displayValue(data?.longitude)}
                  readOnly
                  disabled
                />
              </div>
            </div>

            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Management &amp; Contact
            </h6>
            <div className="row g-3 mb-4">
              <div className="col-md-3">
                <label className="form-label fw-semibold">Manager</label>
                <input
                  className="form-control"
                  value={
                    data?.managerEmail ||
                    (data?.managerUserId != null
                      ? `User #${data.managerUserId}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Contact Name</label>
                <input
                  className="form-control"
                  value={displayValue(data?.contactName)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Phone</label>
                <input
                  className="form-control"
                  value={displayValue(data?.phone)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Email</label>
                <input
                  className="form-control"
                  value={displayValue(data?.email)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold">
                  Dock Instructions
                </label>
                <textarea
                  rows="2"
                  className="form-control"
                  value={displayValue(data?.dockInstructions)}
                  readOnly
                  disabled
                />
              </div>
            </div>

            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Audit Information
            </h6>
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label fw-semibold">Created By</label>
                <input
                  className="form-control"
                  value={
                    data?.createdByEmail ||
                    (data?.createdBy != null ? `User #${data.createdBy}` : "—")
                  }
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
                <label className="form-label fw-semibold">Updated By</label>
                <input
                  className="form-control"
                  value={
                    data?.updatedByEmail ||
                    (data?.updatedBy != null ? `User #${data.updatedBy}` : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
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
                Edit Warehouse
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

export default WarehouseModal;
