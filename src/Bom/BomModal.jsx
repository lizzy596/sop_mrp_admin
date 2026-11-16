import React from "react";
import BomItem from "./BomItem"; // Make sure the path matches your project structure

const BomModal = ({ isOpen, toggle, data, title }) => {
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
              {title}: {data?.bom?.productNumber ? `${data.bom.productNumber}` : ""}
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
            {/* Main BOM Info Form */}
            <form className="row g-3 mb-4">
           
        
              <div className="col-md-6">
                <label htmlFor="inputDescription" className="form-label">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputDescription"
                  placeholder={data?.bom?.productDescription || "No description provided"}
                  disabled
                />
              </div>
            </form>

            <hr />

            {/* Mapped BOM Items */}
            <h6 className="mb-3">Associated Items</h6>
            {data?.items && data.items.length > 0 ? (
              data.items.map((item) => (
                <BomItem key={item.id} data={item} />
              ))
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