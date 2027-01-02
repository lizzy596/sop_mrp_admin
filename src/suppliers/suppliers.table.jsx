import authService from "../Auth/auth.service";
import {
  SUPPLIER_APPROVAL_BADGE,
  SUPPLIER_STATUS_BADGE,
  SUPPLIER_TYPE_BADGE,
  formatLabel,
} from "./supplier.constants";

const supplierColumns = ({
  onView,
  onEdit,
  onAddAddress,
  onAddContact,
  onDelete,
  isBusy = false,
}) => {
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Code",
      field: "supplierCode",
      minWidth: "120px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {row?.supplierCode ?? "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Name",
      field: "name",
      minWidth: "175px",
      selector: (row) => <span className="name-text">{row?.name ?? "—"}</span>,
      sortable: true,
    },
    {
      name: "Type",
      field: "supplierType",
      minWidth: "165px",
      selector: (row) => {
        const type = row?.supplierType ?? "—";
        const badgeClass = SUPPLIER_TYPE_BADGE[type] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{formatLabel(type)}</span>;
      },
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      minWidth: "115px",
      selector: (row) => {
        const status = row?.status ?? "—";
        const badgeClass = SUPPLIER_STATUS_BADGE[status] || "bg-secondary";
        return (
          <span className={`badge ${badgeClass}`}>{formatLabel(status)}</span>
        );
      },
      sortable: true,
    },
    {
      name: "Approval",
      field: "approvalStatus",
      minWidth: "115px",
      selector: (row) => {
        const approval = row?.approvalStatus ?? "—";
        const badgeClass = SUPPLIER_APPROVAL_BADGE[approval] || "bg-secondary";
        return (
          <span className={`badge ${badgeClass}`}>{formatLabel(approval)}</span>
        );
      },
      sortable: true,
    },
    {
      name: "Lead Time",
      field: "defaultLeadTimeDays",
      width: "105px",
      selector: (row) => (
        <span className="name-text">
          {row?.defaultLeadTimeDays != null
            ? `${row.defaultLeadTimeDays}d`
            : "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Currency",
      field: "currencyCode",
      width: "100px",
      selector: (row) => (
        <span className="name-text">{row?.currencyCode ?? "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "220px",
      width: "220px",
      selector: (row) => (
        <div
          className="btn-group btn-group-sm flex-nowrap"
          role="group"
          aria-label="Supplier actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View supplier details"
            aria-label={`View supplier ${row?.name}`}
            onClick={() => onView(row)}
          >
            <i className="bi bi-eye" />
          </button>

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Edit supplier"
              aria-label={`Edit supplier ${row?.name}`}
              disabled={isBusy}
              onClick={() => onEdit(row)}
            >
              <i className="bi bi-pencil" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-info"
              title="Add supplier address"
              aria-label={`Add address for ${row?.name}`}
              disabled={isBusy}
              onClick={() => onAddAddress(row)}
            >
              <i className="bi bi-geo-alt-fill" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-success"
              title="Add supplier contact"
              aria-label={`Add contact for ${row?.name}`}
              disabled={isBusy}
              onClick={() => onAddContact(row)}
            >
              <i className="bi bi-person-plus-fill" />
            </button>
          )}

          {canManage && (
            <button
              type="button"
              className="btn btn-outline-danger"
              title="Delete supplier"
              aria-label={`Delete supplier ${row?.name}`}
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

export default supplierColumns;
