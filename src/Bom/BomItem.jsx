import React from "react";

const BomItem = ({ data, isEditable, onChange, onRemove }) => {
  return (
    <div className="card card-body mb-2 bg-light">
      <div className="row g-3 align-items-center">
        <div className="col-md-5">
          <label className="form-label">Bom Item</label>
          <input
            type="text"
            className="form-control"
            value={data?.childItemNumber || ""}
            onChange={(e) => isEditable && onChange(data.id, "childItemNumber", e.target.value)}
            placeholder="Enter child item number"
            disabled={!isEditable || data?.isExisting} // Disable if not editable, or if it's already persisted and you only want quantities editable
          />
        </div>

        <div className="col-md-5">
          <label className="form-label">Quantity</label>
          <input
            type="number"
            min="1"
            className="form-control"
            value={data?.quantity ?? ""}
            onChange={(e) => isEditable && onChange(data.id, "quantity", e.target.value)}
            placeholder="Quantity"
            disabled={!isEditable}
          />
        </div>

        {isEditable && (
          <div className="col-md-2 d-flex align-items-end mt-4">
            <button
              type="button"
              className="btn btn-outline-danger w-100"
              onClick={() => onRemove(data.id)}
            >
              <i className="bi bi-trash"></i>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BomItem;