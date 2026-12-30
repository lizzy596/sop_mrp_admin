const formatTimestamp = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const AdjustmentCodeModal = ({ isOpen, toggle, data }) => (
  <div
    className={`modal fade ${isOpen ? "show" : ""}`}
    tabIndex="-1"
    style={{ display: isOpen ? "block" : "none" }}
    role="dialog"
    aria-modal={isOpen}
    aria-labelledby="adjustmentCodeModalTitle"
  >
    <div className="modal-dialog">
      <div className="modal-content">
        <div className="modal-header">
          <h5 className="modal-title" id="adjustmentCodeModalTitle">
            Adjustment Reason Code {data?.code ? `(${data.code})` : ""}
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
              <label htmlFor="adjCodeViewCode" className="form-label">
                Code
              </label>
              <input
                id="adjCodeViewCode"
                className="form-control"
                value={data?.code ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="adjCodeViewName" className="form-label">
                Name
              </label>
              <input
                id="adjCodeViewName"
                className="form-control"
                value={data?.name ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-12">
              <label htmlFor="adjCodeViewDescription" className="form-label">
                Description
              </label>
              <textarea
                id="adjCodeViewDescription"
                className="form-control"
                rows="3"
                value={data?.description ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="adjCodeViewCreatedAt" className="form-label">
                Created At
              </label>
              <input
                id="adjCodeViewCreatedAt"
                className="form-control"
                value={formatTimestamp(data?.createdAt)}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="adjCodeViewUpdatedAt" className="form-label">
                Updated At
              </label>
              <input
                id="adjCodeViewUpdatedAt"
                className="form-control"
                value={formatTimestamp(data?.updatedAt)}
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

export default AdjustmentCodeModal;
