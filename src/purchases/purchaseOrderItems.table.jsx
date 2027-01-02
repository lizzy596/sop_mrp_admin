import authService from "../Auth/auth.service";
import { formatDate, formatMoney } from "./purchase.constants";

const purchaseOrderItemColumns = ({
  onView,
  onEdit,
  onDelete,
  isBusy = false,
}) => {
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "PO #",
      field: "purchaseOrderId",
      minWidth: "150px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {row?.poNumber || `PO #${row?.purchaseOrderId}`}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Line",
      field: "lineNumber",
      width: "75px",
      selector: (row) => (
        <span className="badge bg-light text-dark border">
          #{row?.lineNumber ?? "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Item",
      field: "itemId",
      minWidth: "165px",
      selector: (row) => (
        <div>
          <div className="fw-medium">
            {row?.itemNumber || `Item #${row?.itemId}`}
          </div>
          {row?.description && (
            <small className="text-muted text-truncate d-block" style={{ maxWidth: "180px" }}>
              {row.description}
            </small>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      name: "Qty Ordered",
      field: "quantityOrdered",
      minWidth: "125px",
      selector: (row) => (
        <span className="name-text">
          {row?.quantityOrdered ?? "—"} {row?.unitOfMeasure ?? ""}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Unit Price",
      field: "unitPrice",
      minWidth: "115px",
      selector: (row) => (
        <span className="name-text">
          {formatMoney(row?.unitPrice, "", 6)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Line Total",
      field: "lineTotal",
      minWidth: "115px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {formatMoney(row?.lineTotal, "", 2)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Expected Delivery",
      field: "expectedDeliveryDate",
      minWidth: "130px",
      selector: (row) => (
        <span className="name-text">
          {formatDate(row?.expectedDeliveryDate || row?.requestedDeliveryDate)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Work Order",
      field: "workOrderId",
      minWidth: "135px",
      selector: (row) => (
        <span className="name-text">
          {row?.workOrderNumber ||
            (row?.workOrderId != null ? `WO #${row.workOrderId}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "145px",
      width: "145px",
      selector: (row) => (
        <div
          className="btn-group btn-group-sm flex-nowrap"
          role="group"
          aria-label="Purchase order item actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View purchase item details"
            aria-label={`View purchase item line ${row?.lineNumber}`}
            onClick={() => onView(row)}
          >
            <i className="bi bi-eye" />
          </button>

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Edit purchase item"
              aria-label={`Edit purchase item line ${row?.lineNumber}`}
              disabled={isBusy}
              onClick={() => onEdit(row)}
            >
              <i className="bi bi-pencil" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-danger"
              title="Delete purchase item"
              aria-label={`Delete purchase item line ${row?.lineNumber}`}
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

export default purchaseOrderItemColumns;
