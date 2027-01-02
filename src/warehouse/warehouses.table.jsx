import authService from "../Auth/auth.service";
import {
  WAREHOUSE_STATUS_BADGE,
  WAREHOUSE_TYPE_BADGE,
  formatWarehouseLocation,
} from "./warehouse.constants";

const warehouseColumns = ({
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
      name: "Name",
      field: "name",
      minWidth: "180px",
      selector: (row) => (
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="name-text fw-semibold">{row?.name ?? "—"}</span>
          {row?.isDefault && (
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
              Default
            </span>
          )}
        </div>
      ),
      sortable: true,
    },
    {
      name: "Type",
      field: "warehouseType",
      minWidth: "145px",
      selector: (row) => {
        const type = row?.warehouseType ?? "—";
        const badgeClass = WAREHOUSE_TYPE_BADGE[type] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{type}</span>;
      },
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      minWidth: "110px",
      selector: (row) => {
        const status = row?.status ?? "—";
        const badgeClass = WAREHOUSE_STATUS_BADGE[status] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Location",
      field: "city",
      minWidth: "170px",
      selector: (row) => (
        <span className="name-text">{formatWarehouseLocation(row)}</span>
      ),
      sortable: true,
    },
    {
      name: "Manager / Contact",
      field: "managerUserId",
      minWidth: "180px",
      selector: (row) => (
        <span className="name-text">
          {row?.managerEmail || row?.contactName || "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Capabilities",
      field: "isReceivingEnabled",
      minWidth: "160px",
      selector: (row) => (
        <div className="d-flex gap-1 flex-wrap">
          <span
            className={`badge ${
              row?.isReceivingEnabled
                ? "bg-success-subtle text-success border border-success-subtle"
                : "bg-light text-muted border"
            }`}
          >
            {row?.isReceivingEnabled ? "Recv: On" : "Recv: Off"}
          </span>
          <span
            className={`badge ${
              row?.isShippingEnabled
                ? "bg-info-subtle text-info-emphasis border border-info-subtle"
                : "bg-light text-muted border"
            }`}
          >
            {row?.isShippingEnabled ? "Ship: On" : "Ship: Off"}
          </span>
        </div>
      ),
      sortable: false,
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
          aria-label="Warehouse actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View warehouse details"
            aria-label={`View warehouse ${row?.name}`}
            onClick={() => onView(row)}
          >
            <i className="bi bi-eye" />
          </button>

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Edit warehouse"
              aria-label={`Edit warehouse ${row?.name}`}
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
              title="Delete warehouse"
              aria-label={`Delete warehouse ${row?.name}`}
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

export default warehouseColumns;
