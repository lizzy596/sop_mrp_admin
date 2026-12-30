const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const AllocationModal = ({ isOpen, toggle, data, title }) => {
  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
      role="dialog"
      aria-modal={isOpen}
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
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
            <form className="row g-3">
              <div className="col-md-4">
                <label htmlFor="inputItemNumber" className="form-label">
                  Item Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputItemNumber"
                  value={data?.itemNumber ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputAllocationType" className="form-label">
                  Allocation Type
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputAllocationType"
                  value={data?.allocationType ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputAllocationStatus" className="form-label">
                  Status
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputAllocationStatus"
                  value={data?.status ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputAssignedTo" className="form-label">
                  Assigned To
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputAssignedTo"
                  value={data?.assignedToEmail ?? data?.assignedToUserId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputIssuedBy" className="form-label">
                  Issued By
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputIssuedBy"
                  value={data?.issuedByEmail ?? data?.issuedByUserId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputWorkOrderId" className="form-label">
                  Work Order ID
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputWorkOrderId"
                  value={data?.workOrderId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputIntakeId" className="form-label">
                  Intake ID
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputIntakeId"
                  value={data?.intakeId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputLotNumbers" className="form-label">
                  Lot Number(s)
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputLotNumbers"
                  value={data?.lotNumbers?.join(", ") ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputSerialNumbers" className="form-label">
                  Serial Number(s)
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputSerialNumbers"
                  value={data?.serialNumbers?.join(", ") ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputConsumableQuantity" className="form-label">
                  Consumable Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputConsumableQuantity"
                  value={data?.consumableQuantity ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputConsumableUom" className="form-label">
                  Consumable Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputConsumableUom"
                  value={data?.consumableUnitOfMeasure ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputAllocationQuantity" className="form-label">
                  Allocation Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputAllocationQuantity"
                  value={data?.allocationQuantity ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputAllocationUom" className="form-label">
                  Allocation Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputAllocationUom"
                  value={data?.allocationUnitOfMeasure ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputIssuedAt" className="form-label">
                  Issued At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputIssuedAt"
                  value={formatDateTime(data?.issuedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputCheckedOutAt" className="form-label">
                  Checked Out At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputCheckedOutAt"
                  value={formatDateTime(data?.checkedOutAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputReturnedAt" className="form-label">
                  Returned At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputReturnedAt"
                  value={formatDateTime(data?.returnedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputCancelledAt" className="form-label">
                  Cancelled At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputCancelledAt"
                  value={formatDateTime(data?.cancelledAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputClosedAt" className="form-label">
                  Closed At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputClosedAt"
                  value={formatDateTime(data?.closedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="inputUpdatedAt" className="form-label">
                  Updated At
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputUpdatedAt"
                  value={formatDateTime(data?.updatedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="inputNotes" className="form-label">
                  Notes
                </label>
                <textarea
                  rows="2"
                  className="form-control"
                  id="inputNotes"
                  value={data?.notes || "No notes provided"}
                  readOnly
                  disabled
                />
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-primary"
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

export default AllocationModal;
