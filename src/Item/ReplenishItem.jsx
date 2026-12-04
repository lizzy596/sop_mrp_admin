import React, { useState, useEffect } from "react";
import itemService from "./item.service";

const ReplenishItem = ({ isOpen, toggle, itemDetails, handleSubmit }) => {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [submittingId, setSubmittingId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    setError("");
    setSubmittingId(null);

    // Support either an array of items or a single item object on itemDetails
    const rawItems = Array.isArray(itemDetails?.items)
      ? itemDetails.items
      : Array.isArray(itemDetails)
        ? itemDetails
        : itemDetails?.item
          ? [itemDetails.item]
          : itemDetails?.id
            ? [itemDetails]
            : [];

    setRows(
      rawItems.map((item) => {
        const qty = Number(item.quantity ?? 0);
        return {
          ...item,
          originalQuantity: qty,
          draftQuantity: qty,
        };
      })
    );
  }, [isOpen, itemDetails]);

  if (!isOpen) return null;

  const handleQuantityInputChange = (id, rawValue) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, draftQuantity: rawValue } : row
      )
    );
  };

const handleUpdateQuantity = async (row) => {
  const trimmed = String(row.draftQuantity ?? "").trim();
  if (trimmed === "") {
    setError("Quantity is required.");
    return;
  }

  // Reject partial numbers like "12abc" or "3.5" before Number() or Number.isInteger() evaluates them
  if (!/^\d+$/.test(trimmed)) {
    setError("Quantity must be a whole number (0 or greater).");
    return;
  }

  const newQty = Number(trimmed);
  const currentQty = Number(row.originalQuantity ?? 0);

  if (!Number.isSafeInteger(newQty) || newQty < 0) {
    setError("Quantity must be a whole number (0 or greater).");
    return;
  }

  if (newQty === currentQty) {
    return;
  }

  setError("");
  setSubmittingId(row.id);

  try {
    // Update item via updateItem route
    const { originalQuantity, draftQuantity, ...baseItem } = row;
    await itemService.updateItem(row.id, {
      ...baseItem,
      quantity: newQty,
    });

    setRows((prev) =>
      prev.map((r) =>
        r.id === row.id
          ? { ...r, originalQuantity: newQty, draftQuantity: newQty }
          : r
      )
    );

    if (typeof handleSubmit === "function") {
      await handleSubmit();
    }
  } catch (err) {
    setError(
      err?.response?.data?.message || "Failed to update item quantity."
    );
  } finally {
    setSubmittingId(null);
  }
};

  const titleLabel =
    itemDetails?.bom?.productNumber ||
    itemDetails?.itemNumber ||
    "Item";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Inventory: {titleLabel}</h5>
            <button
              type="button"
              className="btn-close"
              onClick={toggle}
              disabled={submittingId !== null}
            ></button>
          </div>

          <div className="modal-body">
            {error && <div className="alert alert-danger">{error}</div>}

            <div
              className="table-responsive"
              style={{ maxHeight: "250px", overflowY: "auto" }}
            >
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Item Number</th>
                    <th style={{ width: "130px" }}>Qty</th>
                    <th style={{ width: "160px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="text-center text-muted">
                        No items available.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const isSaving = submittingId === row.id;
                      return (
                        <tr key={row.id}>
                          <td>{row.itemNumber || row.childItemNumber}</td>
                          <td>
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              value={row.draftQuantity}
                              min="0"
                              step="1"
                              disabled={isSaving}
                              onChange={(e) =>
                                handleQuantityInputChange(row.id, e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                type="button"
                                className="btn btn-warning btn-sm text-dark fw-bold"
                                disabled={isSaving}
                                onClick={() => handleUpdateQuantity(row)}
                              >
                                {isSaving ? "Saving..." : "Update"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={toggle}
              disabled={submittingId !== null}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReplenishItem;