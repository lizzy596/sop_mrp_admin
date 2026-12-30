import React from "react";
import { INTAKE_SOURCE_TYPE_OPTIONS } from "./itemIntake.constants";

const formatDateInput = (value) => {
  if (!value) {
    return "";
  }
  return String(value).slice(0, 10);
};

const formatDateTime = (value) => {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const hasValue = (value) => value !== undefined && value !== null;

const getSourceTypeLabel = (value) =>
  INTAKE_SOURCE_TYPE_OPTIONS.find((opt) => opt.value === value)?.label ??
  value ??
  "";

const ItemIntakeModal = ({ isOpen, toggle, data, title = "Item Intake" }) => {
  const receivedQuantity = hasValue(data?.receivedQuantity)
    ? data.receivedQuantity
    : data?.quantity ?? "";
  const receivedUnitOfMeasure =
    data?.receivedUnitOfMeasure || data?.unitOfMeasure || "";
  const initialConsumableQuantity = hasValue(data?.initialConsumableQuantity)
    ? data.initialConsumableQuantity
    : data?.quantity ?? "";
  const remainingConsumableQuantity = hasValue(data?.remainingConsumableQuantity)
    ? data.remainingConsumableQuantity
    : "";
  const consumableUnitOfMeasure =
    data?.consumableUnitOfMeasure || data?.unitOfMeasure || "";
  const initialAllocationQuantity = hasValue(data?.initialAllocationQuantity)
    ? data.initialAllocationQuantity
    : "N/A";
  const remainingAllocationQuantity = hasValue(data?.remainingAllocationQuantity)
    ? data.remainingAllocationQuantity
    : "N/A";
  const allocationUnitOfMeasure = data?.allocationUnitOfMeasure || "N/A";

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
              <div className="col-md-4">
                <label
                  htmlFor="intakeInitialConsumableQuantity"
                  className="form-label"
                >
                  Initial Consumable Qty
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeInitialConsumableQuantity"
                  value={initialConsumableQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label
                  htmlFor="intakeRemainingConsumableQuantity"
                  className="form-label"
                >
                  Remaining Consumable Qty
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeRemainingConsumableQuantity"
                  value={remainingConsumableQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label
                  htmlFor="intakeConsumableUnitOfMeasure"
                  className="form-label"
                >
                  Consumable UOM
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
              <div className="col-md-4">
                <label
                  htmlFor="intakeInitialAllocationQuantity"
                  className="form-label"
                >
                  Initial Allocation Qty
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeInitialAllocationQuantity"
                  value={initialAllocationQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label
                  htmlFor="intakeRemainingAllocationQuantity"
                  className="form-label"
                >
                  Remaining Allocation Qty
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeRemainingAllocationQuantity"
                  value={remainingAllocationQuantity}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label
                  htmlFor="intakeAllocationUnitOfMeasure"
                  className="form-label"
                >
                  Allocation UOM
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeAllocationUnitOfMeasure"
                  value={allocationUnitOfMeasure}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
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
              <div className="col-md-4">
                <label htmlFor="intakeSectionNumber" className="form-label">
                  Section Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeSectionNumber"
                  value={hasValue(data?.sectionNumber) ? data.sectionNumber : "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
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
              <div className="col-md-4">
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
              <div className="col-md-4">
                <label htmlFor="intakeSourceType" className="form-label">
                  Source Type
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeSourceType"
                  value={getSourceTypeLabel(data?.sourceType) || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="intakeSourceId" className="form-label">
                  Source ID
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeSourceId"
                  value={hasValue(data?.sourceId) ? `#${data.sourceId}` : "N/A"}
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
              <div className="col-md-6">
                <label htmlFor="intakeUnitConversionId" className="form-label">
                  Unit Conversion ID
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeUnitConversionId"
                  value={
                    hasValue(data?.unitConversionId)
                      ? `#${data.unitConversionId}`
                      : "N/A"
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
              <div className="col-md-6">
                <label htmlFor="intakeCreatedAt" className="form-label">
                  Created At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeCreatedAt"
                  value={formatDateTime(data?.createdAt) || "N/A"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="intakeUpdatedAt" className="form-label">
                  Updated At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="intakeUpdatedAt"
                  value={formatDateTime(data?.updatedAt) || "N/A"}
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