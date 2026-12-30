const ItemUnitConversionModal = ({ isOpen, toggle, data }) => (
  <div
    className={`modal fade ${isOpen ? "show" : ""}`}
    tabIndex="-1"
    style={{ display: isOpen ? "block" : "none" }}
    role="dialog"
    aria-modal={isOpen}
    aria-labelledby="itemUnitConversionModalTitle"
  >
    <div className="modal-dialog">
      <div className="modal-content">
        <div className="modal-header">
          <h5 className="modal-title" id="itemUnitConversionModalTitle">
            Item Unit Conversion {data?.id ? `#${data.id}` : ""}
          </h5>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={toggle}
          />
        </div>
        <div className="modal-body">
          <form className="row g-3">
            <div className="col-md-6">
              <label htmlFor="conversionViewItemNumber" className="form-label">
                Item Number
              </label>
              <input
                id="conversionViewItemNumber"
                className="form-control"
                value={data?.itemNumber ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="conversionViewDescription" className="form-label">
                Description
              </label>
              <input
                id="conversionViewDescription"
                className="form-control"
                value={data?.description ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="conversionViewAllocationUom" className="form-label">
                Allocation UOM
              </label>
              <input
                id="conversionViewAllocationUom"
                className="form-control"
                value={data?.allocationUom ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="conversionViewConsumableUom" className="form-label">
                Consumable UOM
              </label>
              <input
                id="conversionViewConsumableUom"
                className="form-control"
                value={data?.consumableUom ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="conversionViewRate" className="form-label">
                Conversion Rate
              </label>
              <input
                id="conversionViewRate"
                className="form-control"
                value={data?.conversionRate ?? ""}
                readOnly
                disabled
              />
            </div>
          </form>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={toggle}>
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
);

export default ItemUnitConversionModal;
