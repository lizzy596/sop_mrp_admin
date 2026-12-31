import authService from "../Auth/auth.service";

const ALLOCATION_TYPE_BADGE = {
  ISSUED: "bg-primary",
  CHECKED_OUT: "bg-info text-light",
  RETURNED: "bg-success",
  CANCELLED: "bg-danger",
};

const ALLOCATION_STATUS_BADGE = {
  OPEN: "bg-warning text-dark",
  CLOSED: "bg-secondary",
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const allocationColumns = (
  setView,
  returnAllocationById,
  cancelAllocationById,
  isTransitioning = false
) => {
  const role = authService.userValue?.role;
  const canTransition =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Item Number",
      field: "item_id",
      width: "160px",
      selector: (row) => (
        <span className="name-text">{row?.itemNumber ?? "-"}</span>
      ),
      sortable: true,
    },
    {
      name: "Assigned To",
      field: "assigned_to_user_id",
      minWidth: "180px",
      selector: (row) => (
        <span className="name-text">
          {row?.assignedToEmail || row?.assignedToUserId || "-"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Allocation Type",
      field: "allocation_type",
      width: "140px",
      selector: (row) => {
        const type = row?.allocationType;
        if (!type) return "-";
        const badgeClass = ALLOCATION_TYPE_BADGE[type] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{type}</span>;
      },
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      width: "100px",
      selector: (row) => {
        const status = row?.status;
        if (!status) return "-";
        const badgeClass = ALLOCATION_STATUS_BADGE[status] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Consumable Qty",
      field: "consumable_quantity",
      width: "145px",
      selector: (row) => {
        const qty = row?.consumableQuantity;
        const uom = row?.consumableUnitOfMeasure;
        return (
          <span className="name-text">
            {qty != null ? (uom ? `${qty}/${uom}` : qty) : "-"}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Allocation Qty",
      field: "allocation_quantity",
      width: "145px",
      selector: (row) => {
        const qty = row?.allocationQuantity;
        const uom = row?.allocationUnitOfMeasure;
        return (
          <span className="name-text">
            {qty != null ? (uom ? `${qty}/${uom}` : qty) : "-"}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Lot Number",
      field: "lotNumbers",
      minWidth: "145px",
      selector: (row) => row?.lotNumbers?.join(", ") || "-",
      sortable: false,
    },
    {
      name: "Serial Number",
      field: "serialNumbers",
      minWidth: "145px",
      selector: (row) => row?.serialNumbers?.join(", ") || "-",
      sortable: false,
    },
    {
      name: "Issued At",
      field: "issued_at",
      minWidth: "170px",
      selector: (row) => formatDateTime(row?.issuedAt),
      sortable: true,
    },
    {
      name: "Closed At",
      field: "closed_at",
      minWidth: "170px",
      selector: (row) => formatDateTime(row?.closedAt),
      sortable: true,
    },
    {
      name: "Issued By",
      field: "issued_by_user_id",
      minWidth: "170px",
      selector: (row) => (
        <span className="name-text">
          {row?.issuedByEmail || row?.issuedByUserId || "-"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "150px",
      width: "150px",
      selector: (row) => {
        const isOpenCheckedOut =
          row?.allocationType === "CHECKED_OUT" && row?.status === "OPEN";
        const canCancel =
          row?.allocationType === "ISSUED" || isOpenCheckedOut;

        return (
          <div
            className="btn-group btn-group-sm flex-nowrap"
            role="group"
            aria-label="Allocation actions"
          >
            <button
              type="button"
              className="btn btn-outline-primary"
              aria-label={`View allocation ${row?.id}`}
              title="View allocation"
              onClick={() => setView(row)}
            >
              <i className="bi bi-eye"></i>
            </button>

            {canTransition && isOpenCheckedOut && (
              <button
                type="button"
                className="btn btn-outline-success"
                aria-label={`Return allocation ${row?.id}`}
                title="Return allocation"
                disabled={isTransitioning}
                onClick={() => returnAllocationById(row.id)}
              >
                <i className="bi bi-arrow-return-left"></i>
              </button>
            )}

            {canTransition && canCancel && (
              <button
                type="button"
                className="btn btn-outline-danger"
                aria-label={`Cancel allocation ${row?.id}`}
                title="Cancel allocation"
                disabled={isTransitioning}
                onClick={() => cancelAllocationById(row.id)}
              >
                <i className="bi bi-x-circle"></i>
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default allocationColumns;
