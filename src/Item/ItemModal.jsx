import { CONSUMPTION_MODE_OPTIONS } from "./item.constants";

const getConsumptionModeLabel = (value) =>
  CONSUMPTION_MODE_OPTIONS.find((option) => option.value === value)?.label ??
  value ??
  "";

const ItemModal = ({ isOpen, toggle, data, title }) => {
  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog">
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
              <div className="col-md-6">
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
              <div className="col-md-6">
                <label htmlFor="inputItemType" className="form-label">
                  Item Type
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputItemType"
                  value={data?.itemType ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputQuantity" className="form-label">
                  Quantity
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputQuantity"
                  value={data?.quantity ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputSafetyStock" className="form-label">
                  Safety Stock
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputSafetyStock"
                  value={data?.safetyStock ?? ""}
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
                  value={data?.allocationQuantity ?? "-"}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputConsumptionMode" className="form-label">
                  Consumption Mode
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputConsumptionMode"
                  value={getConsumptionModeLabel(data?.consumptionMode)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputIsAllocated" className="form-label">
                  Allocated
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputIsAllocated"
                  value={
                    data?.isAllocated === undefined || data?.isAllocated === null
                      ? ""
                      : data.isAllocated
                        ? "Yes"
                        : "No"
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputTrackedBy" className="form-label">
                  Tracked By
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputTrackedBy"
                  value={data?.trackedBy ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputUnitOfMeasure" className="form-label">
                  Unit of Measure
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputUnitOfMeasure"
                  value={data?.unitOfMeasure ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputUnitOfAllocation" className="form-label">
                  Unit of Allocation
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputUnitOfAllocation"
                  value={data?.unitOfAllocation ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="inputHasExpiry" className="form-label">
                  Has Expiry
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputHasExpiry"
                  value={
                    data?.hasExpiry === undefined || data?.hasExpiry === null
                      ? ""
                      : data.hasExpiry
                        ? "Yes"
                        : "No"
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="inputDescription" className="form-label">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputDescription"
                  value={data?.description || "No description provided"}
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

export default ItemModal;