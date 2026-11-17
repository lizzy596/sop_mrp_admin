import React, { useState, useEffect, useCallback } from "react";
import bomService from "../Bom/bom.service"; // Ensure path points to your service

const AddItemtoBomModal = ({ isOpen, toggle, bom }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  
  const [bomItems, setBomItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const parentProductNumber = bom?.bom?.productNumber || bom?.productNumber;

  // Fetch current BOM items when modal opens
  const fetchBomItems = useCallback(async () => {
    if (!parentProductNumber) return;
    try {
      // Adjust this service call depending on your backend method (e.g. getBomItemsByParent)
      const response = await bomService.getBomItems ? await bomService.getBomItems(parentProductNumber) : [];
      setBomItems(response.data || response || []);
    } catch (err) {
      console.error("Failed to fetch BOM items", err);
    }
  }, [parentProductNumber]);

  // Reset fields and load existing BOM items when opened/closed
  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setSearchResults([]);
      setSelectedProduct(null);
      setQuantity(1);
      setError("");
      fetchBomItems();
    }
  }, [isOpen, fetchBomItems]);

  // Handle product autocomplete search as user types
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchTerm.trim().length > 1) {
        try {
          // Replace with your actual product search API method
          const response = await bomService.searchProducts ? await bomService.searchProducts(searchTerm) : [];
          setSearchResults(response.data || response || []);
        } catch (err) {
          console.error("Search failed", err);
          setSearchResults([]);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setSearchTerm(product.productNumber + " - " + (product.productDescription || ""));
    setSearchResults([]);
  };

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
        parentItemNumber: parentProductNumber, 
        childItemNumber: selectedProduct.productNumber,
        quantity: Number(quantity),
      };

      await bomService.createBomItem(payload);
      
      // Reset input fields after successful addition
      setSelectedProduct(null);
      setSearchTerm("");
      setQuantity(1);
      
      // Refresh the list of BOM items
      await fetchBomItems();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add item to BOM.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQuantity) => {
    if (newQuantity <= 0) return;
    try {
      // Adjust method name to match your service (e.g., updateBomItem)
      if (bomService.updateBomItem) {
        await bomService.updateBomItem(itemId, { quantity: Number(newQuantity) });
      }
      setBomItems(prev => 
        prev.map(item => item.id === itemId ? { ...item, quantity: Number(newQuantity) } : item)
      );
    } catch (err) {
      setError("Failed to update item quantity.");
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      // Adjust method name to match your service (e.g., deleteBomItem)
      if (bomService.deleteBomItem) {
        await bomService.deleteBomItem(itemId);
      }
      setBomItems(prev => prev.filter(item => item.id !== itemId));
    } catch (err) {
      setError("Failed to delete BOM item.");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Manage BOM Items: {parentProductNumber}</h5>
            <button
              type="button"
              className="btn-close"
              onClick={toggle}
            ></button>
          </div>

          <div className="modal-body">
            {error && <div className="alert alert-danger">{error}</div>}

            {/* Form to Add New Child Item */}
            <form onSubmit={handleAddBomItem} className="card p-3 mb-4 bg-light">
              <h6 className="mb-3">Add Child Item</h6>
              
              <div className="row g-3 align-items-end">
                {/* Autocomplete Search Box */}
                <div className="col-md-6 position-relative">
                  <label htmlFor="productSearch" className="form-label">Search Product</label>
                  <input
                    type="text"
                    id="productSearch"
                    className="form-control"
                    placeholder="Type product number or description..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      if (selectedProduct) setSelectedProduct(null); // Reset selection if typing changes
                    }}
                    autoComplete="off"
                  />
                  {searchResults.length > 0 && (
                    <ul className="list-group position-absolute w-100 shadow-sm" style={{ zIndex: 1000, maxHeight: "200px", overflowY: "auto" }}>
                      {searchResults.map((prod) => (
                        <li
                          key={prod.id || prod.productNumber}
                          className="list-group-item list-group-item-action cursor-pointer"
                          onClick={() => handleSelectProduct(prod)}
                        >
                          <strong>{prod.productNumber}</strong> - {prod.productDescription}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Quantity Input */}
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

                {/* Submit Button */}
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

            {/* List of Existing BOM Items */}
            <h6 className="mb-2">Current BOM Items</h6>
            <div className="table-responsive" style={{ maxHeight: "250px", overflowY: "auto" }}>
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Child Item Number</th>
                    <th>Description</th>
                    <th style={{ width: "130px" }}>Quantity</th>
                    <th style={{ width: "90px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bomItems.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center text-muted">No child items found for this BOM.</td>
                    </tr>
                  ) : (
                    bomItems.map((item) => (
                      <tr key={item.id}>
                        <td>{item.childItemNumber}</td>
                        <td>{item.description || item.productDescription || "N/A"}</td>
                        <td>
                          <input
                            type="number"
                            className="form-control form-control-sm"
                            value={item.quantity}
                            min="0.0001"
                            step="any"
                            onChange={(e) => handleUpdateQuantity(item.id, e.target.value)}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            Delete
                          </button>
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