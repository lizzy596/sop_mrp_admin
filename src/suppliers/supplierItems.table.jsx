import authService from "../Auth/auth.service";
import { formatPrice } from "./supplier.constants";

const supplierItemColumns = ({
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
      name: "Supplier",
      field: "supplierId",
      minWidth: "185px",
      selector: (row) => (
        <div>
          <div className="fw-semibold">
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
      name: "Item",
      field: "itemId",
      minWidth: "145px",
      selector: (row) => (
        <span className="name-text fw-medium">
          {row?.itemNumber || `Item #${row?.itemId}`}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Supplier Item #",
      field: "supplierItemNumber",
      minWidth: "155px",
      selector: (row) => (
        <span className="name-text">{row?.supplierItemNumber || "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Unit Price",
      field: "unitPrice",
      minWidth: "135px",
      selector: (row) => (
        <span className="name-text">
          {formatPrice(row?.unitPrice, row?.currencyCode)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "MOQ / Mult",
      field: "minimumOrderQuantity",
      width: "120px",
      selector: (row) => (
        <span className="name-text">
          {row?.minimumOrderQuantity ?? "—"} / {row?.orderMultiple ?? "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Lead Time",
      field: "leadTimeDays",
      width: "105px",
      selector: (row) => (
        <span className="name-text">
          {row?.leadTimeDays != null ? `${row.leadTimeDays}d` : "Default"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "isActive",
      minWidth: "155px",
      selector: (row) => (
        <div className="d-flex gap-1 flex-wrap">
          <span
            className={`badge ${
              row?.isActive ? "bg-success" : "bg-secondary"
            }`}
          >
            {row?.isActive ? "Active" : "Inactive"}
          </span>
          {row?.isPreferred && (
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
              Preferred
            </span>
          )}
        </div>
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
          aria-label="Supplier item actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View supplier item details"
            aria-label={`View supplier item ${row?.itemNumber || row?.id}`}
            onClick={() => onView(row)}
          >
            <i className="bi bi-eye" />
          </button>

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Edit supplier item"
              aria-label={`Edit supplier item ${row?.itemNumber || row?.id}`}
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
              title="Delete supplier item"
              aria-label={`Delete supplier item ${row?.itemNumber || row?.id}`}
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

export default supplierItemColumns;
