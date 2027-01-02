import authService from "../Auth/auth.service";
import {
  PURCHASE_ORDER_STATUS_BADGE,
  formatDate,
  formatLabel,
  formatMoney,
} from "./purchase.constants";

const purchaseOrderColumns = ({
  onView,
  onEdit,
  onAddItem,
  onDelete,
  isBusy = false,
}) => {
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "PO #",
      field: "poNumber",
      minWidth: "155px",
      selector: (row) => (
        <span className="name-text fw-semibold">{row?.poNumber ?? "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Supplier",
      field: "supplierId",
      minWidth: "175px",
      selector: (row) => (
        <div>
          <div className="fw-medium">
            {row?.supplierName || `Supplier #${row?.supplierId}`}
          </div>
          {row?.supplierCode && (
            <small className="text-muted">{row.supplierCode}</small>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      minWidth: "155px",
      selector: (row) => {
        const status = row?.status ?? "—";
        const badgeClass =
          PURCHASE_ORDER_STATUS_BADGE[status] || "bg-secondary";
        return (
          <span className={`badge ${badgeClass}`}>{formatLabel(status)}</span>
        );
      },
      sortable: true,
    },
    {
      name: "Order Date",
      field: "orderDate",
      width: "115px",
      selector: (row) => (
        <span className="name-text">{formatDate(row?.orderDate)}</span>
      ),
      sortable: true,
    },
    {
      name: "Expected Delivery",
      field: "expectedDeliveryDate",
      minWidth: "135px",
      selector: (row) => (
        <span className="name-text">
          {formatDate(row?.expectedDeliveryDate)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Buyer",
      field: "buyerId",
      minWidth: "160px",
      selector: (row) => (
        <span className="name-text">
          {row?.buyerEmail || (row?.buyerId != null ? `User #${row.buyerId}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Total",
      field: "totalAmount",
      minWidth: "130px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {formatMoney(row?.totalAmount, row?.currencyCode)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "185px",
      width: "185px",
      selector: (row) => (
        <div
          className="btn-group btn-group-sm flex-nowrap"
          role="group"
          aria-label="Purchase order actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View purchase order details"
            aria-label={`View purchase order ${row?.poNumber}`}
            onClick={() => onView(row)}
          >
            <i className="bi bi-eye" />
          </button>

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Edit purchase order"
              aria-label={`Edit purchase order ${row?.poNumber}`}
              disabled={isBusy}
              onClick={() => onEdit(row)}
            >
              <i className="bi bi-pencil" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-success"
              title="Add purchase item"
              aria-label={`Add purchase item to ${row?.poNumber}`}
              disabled={isBusy}
              onClick={() => onAddItem(row)}
            >
              <i className="bi bi-plus-square" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-danger"
              title="Delete purchase order"
              aria-label={`Delete purchase order ${row?.poNumber}`}
              disabled={isBusy}
              onClick={() => onDelete(row)}
            >
              <i className="bi bi-trash" />
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default purchaseOrderColumns;
