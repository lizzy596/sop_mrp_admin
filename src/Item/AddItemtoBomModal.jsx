import React, { useState, useEffect } from "react";
import bomService from "../Bom/bom.service"; // Ensure path points to your service

const AddItemtoBomModal = ({ isOpen, toggle, itemData, bomsList, handleSubmit, title }) => {
  const [selectedBom, setSelectedBom] = useState(null); // Store the full selected BOM object
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  // Reset fields when opened/closed
  useEffect(() => {
    if (isOpen) {
      setSelectedBom(null);
      setQuantity(1);
      setError("");
    }
  }, [isOpen]);

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!selectedBom) {
      setError("Please select a parent BOM product.");
      return;
    }

    if (quantity <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }

    try {
      const payload = {              
        parentItemNumber: selectedBom.productNumber, 
            childItemNumber: itemData?.itemNumber,
            quantity: Number(quantity),
      };

      // Call your service method (using parentItemNumber or bomId depending on your backend endpoint)
      await bomService.createBomItem(payload);
      handleSubmit(); // Refresh parent tables
      toggle(); // Close modal
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add item to BOM.");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <form onSubmit={onSubmit}>
            <div className="modal-header">
              <h5 className="modal-title">{title}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={toggle}
              ></button>
            </div>

            <div className="modal-body">
              {error && <div className="alert alert-danger">{error}</div>}

              <div className="mb-3">
                <label htmlFor="selectParentBom" className="form-label">
                  Select Parent BOM Product
                </label>
                <select
                  id="selectParentBom"
                  className="form-select"
                  value={selectedBom ? JSON.stringify({ id: selectedBom.id, productNumber: selectedBom.productNumber }) : ""}
                  onChange={(e) => {
                    // Parse the selected option's JSON string back into an object
                    const val = e.target.value ? JSON.parse(e.target.value) : null;
                    setSelectedBom(val);
                  }}
                  required
                >
                  <option value="">-- Choose Parent BOM --</option>
                  {bomsList?.map((bom) => (
                    <option 
                      key={bom.id} 
                      value={JSON.stringify({ id: bom.id, productNumber: bom.productNumber })}
                    >
                      {bom.productNumber} - {bom.productDescription}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="inputItemNumber" className="form-label">
                  Child Item Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputItemNumber"
                  value={itemData?.itemNumber || ""}
                  disabled
                />
              </div>

              <div className="mb-3">
                <label htmlFor="inputItemType" className="form-label">
                  Item Type
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputItemType"
                  value={itemData?.itemType || ""}
                  disabled
                />
              </div>

              <div className="mb-3">
                <label htmlFor="inputQuantity" className="form-label">
                  Quantity (Must be &gt; 0)
                </label>
                <input
                  type="number"
                  min="0.0001"
                  step="any"
                  className="form-control"
                  id="inputQuantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="inputDescription" className="form-label">
                  Description
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="inputDescription"
                  value={itemData?.description || "No description provided"}
                  disabled
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={toggle}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Add to BOM
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddItemtoBomModal;