import React from "react";
import BomItem from "./BomItem";

const BomModal = ({ isOpen, toggle, data, title }) => {
  const bomNumber = data?.bom?.itemNumber || data?.bom?.productNumber || "";
  const bomDescription =
    data?.bom?.itemDescription || data?.bom?.productDescription || "";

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
              {title}
              {bomNumber ? `: ${bomNumber}` : ""}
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
            <form className="row g-3 mb-4">
              <div className="col-md-6">
                <label htmlFor="inputDescription" className="form-label">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputDescription"
                  value={bomDescription}
                  placeholder="No description provided"
                  disabled
                  readOnly
                />
              </div>
            </form>

            <hr />

            <h6 className="mb-3">Associated Items</h6>
            {data?.items && data.items.length > 0 ? (
              data.items.map((item) => <BomItem key={item.id} data={item} />)
            ) : (
              <p className="text-muted">No items found for this BOM.</p>
            )}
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

export default BomModal;