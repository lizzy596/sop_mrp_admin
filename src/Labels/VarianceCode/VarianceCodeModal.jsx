const formatTimestamp = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const VarianceCodeModal = ({ isOpen, toggle, data }) => (
  <div
    className={`modal fade ${isOpen ? "show" : ""}`}
    tabIndex="-1"
    style={{ display: isOpen ? "block" : "none" }}
    role="dialog"
    aria-modal={isOpen}
    aria-labelledby="varianceCodeModalTitle"
  >
    <div className="modal-dialog">
      <div className="modal-content">
        <div className="modal-header">
          <h5 className="modal-title" id="varianceCodeModalTitle">
            Variance Reason Code {data?.code ? `(${data.code})` : ""}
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
              <label htmlFor="varianceCodeViewCode" className="form-label">
                Code
              </label>
              <input
                id="varianceCodeViewCode"
                className="form-control"
                value={data?.code ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="varianceCodeViewName" className="form-label">
                Name
              </label>
              <input
                id="varianceCodeViewName"
                className="form-control"
                value={data?.name ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-12">
              <label
                htmlFor="varianceCodeViewDescription"
                className="form-label"
              >
                Description
              </label>
              <textarea
                id="varianceCodeViewDescription"
                className="form-control"
                rows="3"
                value={data?.description ?? ""}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label
                htmlFor="varianceCodeViewCreatedAt"
                className="form-label"
              >
                Created At
              </label>
              <input
                id="varianceCodeViewCreatedAt"
                className="form-control"
                value={formatTimestamp(data?.createdAt)}
                readOnly
                disabled
              />
            </div>
            <div className="col-md-6">
              <label
                htmlFor="varianceCodeViewUpdatedAt"
                className="form-label"
              >
                Updated At
              </label>
              <input
                id="varianceCodeViewUpdatedAt"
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

export default VarianceCodeModal;
