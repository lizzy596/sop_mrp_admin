import { useCallback, useEffect, useState } from "react";
import purchaseService from "./purchase.service";
import {
  PURCHASE_ORDER_STATUS_BADGE,
  formatDate,
  formatDateTime,
  formatLabel,
  formatMoney,
} from "./purchase.constants";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const displayValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== ""
    ? String(value)
    : "—";

const PurchaseOrderModalContent = ({
  toggle,
  data,
  canManage = false,
  refreshVersion = 0,
  onEditOrder,
  onAddItem,
  onEditItem,
  onDeleteItem,
}) => {
  const [lineItems, setLineItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);

  const loadLineItems = useCallback(async () => {
    if (!data?.id) return;
    setLoadingItems(true);
    try {
      const res = await purchaseService.getAllPurchaseOrderItems({
        purchaseOrderId: data.id,
        page: 1,
        limit: 100,
        sortBy: "lineNumber:asc",
      });
      if (res && !res.isError) {
        setLineItems(extractList(res));
      }
    } catch (err) {
      console.error("Failed to load purchase order items:", err);
    } finally {
      setLoadingItems(false);
    }
  }, [data?.id]);

  useEffect(() => {
    loadLineItems();
  }, [loadLineItems, refreshVersion]);

  const statusBadge =
    PURCHASE_ORDER_STATUS_BADGE[data?.status] || "bg-secondary";
  const currency = data?.currencyCode || "USD";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchaseOrderModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5
              className="modal-title d-flex align-items-center flex-wrap gap-2"
              id="purchaseOrderModalTitle"
            >
              <span>
                Purchase Order{data?.poNumber ? `: ${data.poNumber}` : ""}
              </span>
              {data?.status && (
                <span className={`badge ${statusBadge}`}>
                  {formatLabel(data.status)}
                </span>
              )}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>

          <div className="modal-body">
            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Order Summary
            </h6>
            <div className="row g-3 mb-4">
              <div className="col-md-3">
                <label className="form-label fw-semibold">PO Number</label>
                <input
                  className="form-control"
                  value={displayValue(data?.poNumber)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Supplier</label>
                <input
                  className="form-control"
                  value={
                    data?.supplierCode || data?.supplierName
                      ? `${data?.supplierCode ? `${data.supplierCode} — ` : ""}${data?.supplierName ?? ""}`
                      : data?.supplierId != null
                        ? `Supplier #${data.supplierId}`
                        : "—"
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-2">
                <label className="form-label fw-semibold">Order Date</label>
                <input
                  className="form-control"
                  value={formatDate(data?.orderDate)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Expected Delivery
                </label>
                <input
                  className="form-control"
                  value={formatDate(data?.expectedDeliveryDate)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label className="form-label fw-semibold">Payment Terms</label>
                <input
                  className="form-control"
                  value={displayValue(data?.paymentTerms)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Supplier Reference
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.supplierReference)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">
                  Shipping Method
                </label>
                <input
                  className="form-control"
                  value={displayValue(data?.shippingMethod)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Buyer</label>
                <input
                  className="form-control"
                  value={
                    data?.buyerEmail ||
                    (data?.buyerId != null ? `User #${data.buyerId}` : "—")
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Shipping Warehouse
                </label>
                <input
                  className="form-control"
                  value={
                    data?.shippingAddressName ||
                    (data?.shippingAddressId != null
                      ? `Warehouse #${data.shippingAddressId}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">
                  Billing Warehouse
                </label>
                <input
                  className="form-control"
                  value={
                    data?.billingAddressName ||
                    (data?.billingAddressId != null
                      ? `Warehouse #${data.billingAddressId}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Currency</label>
                <input
                  className="form-control"
                  value={currency}
                  readOnly
                  disabled
                />
              </div>

              {data?.notes && (
                <div className="col-12">
                  <label className="form-label fw-semibold">Notes</label>
                  <textarea
                    rows="2"
                    className="form-control"
                    value={data.notes}
                    readOnly
                    disabled
                  />
                </div>
              )}
            </div>

            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Financials
            </h6>
            <div className="row g-3 mb-4">
              <div className="col-md-2">
                <label className="form-label fw-semibold">Subtotal</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.subtotal, currency)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-2">
                <label className="form-label fw-semibold">Tax</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.taxAmount, currency)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-2">
                <label className="form-label fw-semibold">Shipping</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.shippingCost, currency)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Discount</label>
                <input
                  className="form-control"
                  value={formatMoney(data?.discountAmount, currency)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Total Amount</label>
                <input
                  className="form-control fw-bold"
                  value={formatMoney(data?.totalAmount, currency)}
                  readOnly
                  disabled
                />
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0">
                Purchase Order Items ({lineItems.length})
              </h6>
              {canManage && onAddItem && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onAddItem(data)}
                >
                  <i className="bi bi-plus-square me-1" />
                  Add Purchase Item
                </button>
              )}
            </div>

            {loadingItems ? (
              <p className="text-muted">Loading purchase order items...</p>
            ) : lineItems.length > 0 ? (
              <div className="table-responsive mb-4">
                <table className="table table-sm table-bordered align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Line</th>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Unit Price</th>
                      <th>Discount</th>
                      <th>Tax %</th>
                      <th>Line Total</th>
                      <th>Expected Delivery</th>
                      <th>Work Order</th>
                      {canManage && <th style={{ width: "95px" }}>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((line) => (
                      <tr key={line.id}>
                        <td>#{line.lineNumber}</td>
                        <td>
                          <div className="fw-medium">
                            {line.itemNumber || `Item #${line.itemId}`}
                          </div>
                          {line.description && (
                            <small className="text-muted">
                              {line.description}
                            </small>
                          )}
                        </td>
                        <td>
                          {line.quantityOrdered} {line.unitOfMeasure}
                        </td>
                        <td>{formatMoney(line.unitPrice, currency, 6)}</td>
                        <td>{formatMoney(line.discountAmount, currency)}</td>
                        <td>{line.taxRate ?? 0}%</td>
                        <td className="fw-semibold">
                          {formatMoney(line.lineTotal, currency)}
                        </td>
                        <td>
                          {formatDate(
                            line.expectedDeliveryDate ||
                              line.requestedDeliveryDate
                          )}
                        </td>
                        <td>
                          {line.workOrderNumber ||
                            (line.workOrderId != null
                              ? `WO #${line.workOrderId}`
                              : "—")}
                        </td>
                        {canManage && (
                          <td>
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                title="Edit purchase item"
                                onClick={() => onEditItem?.(line, data)}
                              >
                                <i className="bi bi-pencil" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                title="Delete purchase item"
                                onClick={() =>
                                  onDeleteItem?.(line, loadLineItems)
                                }
                              >
                                <i className="bi bi-trash" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted mb-4">
                No items added to this purchase order yet.
              </p>
            )}

            <h6 className="text-muted text-uppercase small fw-semibold mb-2">
              Audit Information
            </h6>
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label fw-semibold">Created By</label>
                <input
                  className="form-control"
                  value={
                    data?.createdByEmail ||
                    (data?.createdBy != null ? `User #${data.createdBy}` : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Approved By</label>
                <input
                  className="form-control"
                  value={
                    data?.approvedByEmail ||
                    (data?.approvedBy != null
                      ? `User #${data.approvedBy}`
                      : "—")
                  }
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Approved At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.approvedAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label className="form-label fw-semibold">Created At</label>
                <input
                  className="form-control"
                  value={formatDateTime(data?.createdAt)}
                  readOnly
                  disabled
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            {canManage && onEditOrder && data?.id != null && (
              <button
                type="button"
                className="btn btn-outline-secondary me-auto"
                onClick={() => {
                  toggle();
                  onEditOrder(data);
                }}
              >
                Edit Purchase Order
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={toggle}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const PurchaseOrderModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const modalKey = `po-view-${data?.id ?? "none"}`;
  return <PurchaseOrderModalContent key={modalKey} data={data} {...props} />;
};

export default PurchaseOrderModal;
