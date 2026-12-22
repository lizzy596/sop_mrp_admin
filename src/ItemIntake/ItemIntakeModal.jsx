import React from "react";

const formatDateInput = (value) => {
  if (!value) {
    return "";
  }
  return String(value).slice(0, 10);
};

const formatCreatedAt = (value) => {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const hasValue = (value) => value !== undefined && value !== null;

const ItemIntakeModal = ({ isOpen, toggle, data, title = "Item Intake" }) => {
  const receivedQuantity = hasValue(data?.receivedQuantity)
    ? data.receivedQuantity
    : data?.quantity ?? "";
  const receivedUnitOfMeasure =
    data?.receivedUnitOfMeasure || data?.unitOfMeasure || "";
  const consumableQuantity = hasValue(data?.consumableQuantity)
    ? data.consumableQuantity
    : hasValue(data?.listedQuantity)
      ? data.listedQuantity
      : data?.quantity ?? "";
  const consumableUnitOfMeasure =
    data?.consumableUnitOfMeasure ||
    data?.listedUnitOfMeasure ||
    data?.unitOfMeasure ||
    "";
  const accountingQuantity = hasValue(data?.accountingQuantity)
    ? data.accountingQuantity
    : "N/A";
  const accountingUnitOfMeasure = data?.accountingUnitOfMeasure || "N/A";

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title} {data?.id ? `#${data.id}` : ""}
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
            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="intakeItemNumber" className="form-label">
                  Item Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeItemNumber"
                  value={data?.itemNumber ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeStatus" className="form-label">
                  Status
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeStatus"
                  value={data?.status ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeReceivedQuantity" className="form-label">
                  Received Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeReceivedQuantity"
                  value={receivedQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label
                  htmlFor="intakeReceivedUnitOfMeasure"
                  className="form-label"
                >
                  Received Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeReceivedUnitOfMeasure"
                  value={receivedUnitOfMeasure}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeConsumableQuantity" className="form-label">
                  Consumable Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeConsumableQuantity"
                  value={consumableQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label
                  htmlFor="intakeConsumableUnitOfMeasure"
                  className="form-label"
                >
                  Consumable Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeConsumableUnitOfMeasure"
                  value={consumableUnitOfMeasure}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeAccountingQuantity" className="form-label">
                  Accounting Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeAccountingQuantity"
                  value={accountingQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label
                  htmlFor="intakeAccountingUnitOfMeasure"
                  className="form-label"
                >
                  Accounting Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeAccountingUnitOfMeasure"
                  value={accountingUnitOfMeasure}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeLotNumber" className="form-label">
                  Lot Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeLotNumber"
                  value={data?.lotNumber || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeSerialNumber" className="form-label">
                  Serial Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeSerialNumber"
                  value={data?.serialNumber || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeExpirationDate" className="form-label">
                  Expiration Date
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeExpirationDate"
                  value={formatDateInput(data?.expirationDate) || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeReceivedBy" className="form-label">
                  Received By
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeReceivedBy"
                  value={
                    hasValue(data?.receivedBy) ? `#${data.receivedBy}` : "N/A"
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="intakeDescription" className="form-label">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeDescription"
                  value={data?.description || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="intakeNotes" className="form-label">
                  Notes
                </label>
                <textarea
                  rows="2"
                  className="form-control"
                  id="intakeNotes"
                  value={data?.notes || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="intakeCreatedAt" className="form-label">
                  Created At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeCreatedAt"
                  value={formatCreatedAt(data?.createdAt) || "N/A"}
                  readOnly
                  disabled
                />
              </div>
            </form>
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
  );
};

export default ItemIntakeModal;