import React, { useState, useEffect } from "react";
import bomService from "../Bom/bom.service"; 
import itemService from "./item.service"; 

const AddItemtoBomModal = ({ isOpen, toggle, bomDetails, handleSubmit }) => {
  const [bomItems, setBomItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Initialize local editable items state whenever modal opens or bomDetails updates
  useEffect(() => {
    if (isOpen) {
      setBomItems(bomDetails?.items || []);
      setSearchTerm("");
      setSelectedProduct(null);
      setQuantity(1);
      setError("");
    }
  }, [isOpen, bomDetails]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.trim().length > 1 && !selectedProduct) {
        try {
          const response = await itemService.getAllItems({ search: searchTerm });
          const itemsList = response.data?.results?.filter((i) => i.itemNumber !== bomDetails?.bom?.productNumber) || response.data || response || [];
          setSearchResults(itemsList);
        } catch (err) {
          console.error("Search failed", err);
          setSearchResults([]);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, selectedProduct, bomDetails]);

  if (!isOpen) return null;

  const handleAddBomItem = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedProduct) {
      setError("Please select a product from the search results.");
      return;
    }

    if (quantity <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }

    try {
      setLoading(true);
      const payload = {              
        parentItemNumber: bomDetails?.bom?.productNumber, 
        childItemNumber: selectedProduct?.itemNumber,
        quantity: Number(quantity),
      };

      await bomService.createBomItem(payload);
      
      setSelectedProduct(null);
      setSearchTerm("");
      setQuantity(1);
      
      if (handleSubmit) handleSubmit();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add item to BOM.");
    } finally {
      const res = await bomService.getBomById(bomDetails?.bom?.id)
      setBomItems(res?.data?.items || []);
      setLoading(false);
    }
  };

  // Handle local typing change in the table input
  const handleQuantityInputChange = (itemId, val) => {
    setBomItems(prev =>
      prev.map(item => item.id === itemId ? { ...item, quantity: val } : item)
    );
  };

  // Send complete payload matching UpdateBomItemRequestDto when yellow Update button is clicked
  const handleUpdateQuantity = async (item, currentQuantity) => {
    if (currentQuantity <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }
    try {
      setError("");
      if (bomService.updateBomItem) {
        const payload = {
          parentItemNumber: bomDetails?.bom?.productNumber,
          childItemNumber: item.childItemNumber,
          quantity: Number(currentQuantity)
        };
        await bomService.updateBomItem(item.id, payload);
      }
      if (handleSubmit) handleSubmit();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update item quantity.");
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      if (bomService.deleteBomItem) {
        await bomService.deleteBomItem(itemId);
      }
      setBomItems(prev => prev.filter(item => item.id !== itemId));
      if (handleSubmit) handleSubmit();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete BOM item.");
    }
  };

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">BOM: {bomDetails?.bom?.productNumber}</h5>
            <button
              type="button"
              className="btn-close"
              onClick={toggle}
            ></button>
          </div>

          <div className="modal-body">
            {error && <div className="alert alert-danger">{error}</div>}
            
            <form onSubmit={handleAddBomItem} className="card p-3 mb-4 bg-light">
              <h6 className="mb-3">Add Item to Bom</h6>
              
              <div className="row g-3 align-items-end">
                <div className="col-md-6 position-relative">
                  <label htmlFor="productSearch" className="form-label">Search Item Number</label>
                  <input
                    type="text"
                    id="productSearch"
                    className="form-control"
                    placeholder="Type to search..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      if (selectedProduct) setSelectedProduct(null); 
                    }}
                    autoComplete="off"
                  />
                  
                  {searchResults.length > 0 && (
                    <ul 
                      className="list-group position-absolute w-100 shadow-sm" 
                      style={{ zIndex: 1000, maxHeight: "200px", overflowY: "auto", top: "100%" }}
                    >
                      {searchResults.map((prod) => (
                        <li
                          key={prod.id || prod.itemNumber}
                          className="list-group-item list-group-item-action"
                          style={{ cursor: "pointer" }}
                          onClick={() => {
                            setSelectedProduct(prod);
                            setSearchTerm(`${prod.itemNumber} - ${prod.description || ""}`);
                            setSearchResults([]); 
                          }}
                        >
                          <strong>{prod.itemNumber}</strong> - {prod.description}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="col-md-3">
                  <label htmlFor="inputQuantity" className="form-label">Quantity</label>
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

                <div className="col-md-3">
                  <button 
                    type="submit" 
                    className="btn btn-primary w-100" 
                    disabled={loading || !selectedProduct}
                  >
                    {loading ? "Adding..." : "Add Item"}
                  </button>
                </div>
              </div>
            </form>

            <h6 className="mb-2">Current BOM Items</h6>
            <div className="table-responsive" style={{ maxHeight: "250px", overflowY: "auto" }}>
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Item Number</th>
                    <th style={{ width: "130px" }}>Qty</th>
                    <th style={{ width: "160px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bomItems.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="text-center text-muted">No child items found for this BOM.</td>
                    </tr>
                  ) : (
                    bomItems.map((item) => (
                      <tr key={item.id}>
                        <td>{item.childItemNumber}</td>
                        <td>
                          <input
                            type="number"
                            className="form-control form-control-sm"
                            value={item.quantity}
                            min="0.0001"
                            step="any"
                            onChange={(e) => handleQuantityInputChange(item.id, e.target.value)}
                          />
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-warning btn-sm text-dark fw-bold"
                              onClick={() => handleUpdateQuantity(item, item.quantity)}
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteItem(item.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={toggle}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddItemtoBomModal;