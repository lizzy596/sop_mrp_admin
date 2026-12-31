import authService from "../Auth/auth.service";

const STATUS_BADGE = {
  PENDING_APPROVAL: "bg-warning text-dark",
  POSTED: "bg-success",
  REJECTED: "bg-danger",
  CANCELLED: "bg-secondary",
};

const TXN_TYPE_BADGE = {
  ADJUSTMENT: "bg-primary",
  SCRAP: "bg-danger",
  TRANSFER_IN: "bg-info text-dark",
  TRANSFER_OUT: "bg-secondary",
};

const formatDate = (value) => {
  if (!value) return "—";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${month}-${day}-${year.slice(-2)}`;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

const inventoryAdjustmentColumns = ({
  onView,
  onApprove,
  onReject,
  onCancel,
  onDelete,
  userLookup = {},
  currentUserId = null,
  isBusy = false,
}) => {
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Adjustment #",
      field: "adjustmentNumber",
      minWidth: "175px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {row?.adjustmentNumber ?? "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Type",
      field: "transactionTypeCode",
      minWidth: "130px",
      selector: (row) => {
        const code = row?.transactionTypeCode ?? "—";
        const badgeClass = TXN_TYPE_BADGE[code] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{code}</span>;
      },
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      minWidth: "155px",
      selector: (row) => {
        const status = row?.status ?? "—";
        const badgeClass = STATUS_BADGE[status] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Reason",
      field: "reasonCode",
      minWidth: "155px",
      selector: (row) => (
        <span className="name-text">{row?.reasonCode ?? "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Lines",
      field: "id",
      width: "75px",
      selector: (row) => (
        <span className="badge bg-light text-dark border">
          {Array.isArray(row?.items) ? row.items.length : 0}
        </span>
      ),
      sortable: false,
    },
    {
      name: "Date",
      field: "adjustmentDate",
      width: "110px",
      selector: (row) => (
        <span className="name-text">{formatDate(row?.adjustmentDate)}</span>
      ),
      sortable: true,
    },
    {
      name: "Created By",
      field: "createdByUserId",
      minWidth: "160px",
      selector: (row) => (
        <span className="name-text">
          {row?.createdByUserId != null
            ? userLookup[row.createdByUserId] || `User #${row.createdByUserId}`
            : "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "205px",
      width: "205px",
      selector: (row) => {
        const isPending = row?.status === "PENDING_APPROVAL";
        const isPosted = row?.status === "POSTED";
        const isSelfCreated =
          currentUserId != null &&
          row?.createdByUserId != null &&
          Number(currentUserId) === Number(row.createdByUserId);

        return (
          <div
            className="btn-group btn-group-sm flex-nowrap"
            role="group"
            aria-label="Inventory adjustment actions"
          >
            <button
              type="button"
              className="btn btn-outline-primary"
              title="View adjustment details"
              aria-label={`View adjustment ${row?.adjustmentNumber}`}
              onClick={() => onView(row)}
            >
              <i className="bi bi-eye" />
            </button>

            {canManage && isPending && (
              <button
                type="button"
                className="btn btn-outline-success"
                title={
                  isSelfCreated
                    ? "Creator cannot approve their own adjustment"
                    : "Approve and post adjustment"
                }
                aria-label={`Approve adjustment ${row?.adjustmentNumber}`}
                disabled={isBusy || isSelfCreated}
                onClick={() => onApprove(row)}
              >
                <i className="bi bi-check-circle" />
              </button>
            )}

            {canManage && isPending && (
              <button
                type="button"
                className="btn btn-outline-warning"
                title="Reject adjustment"
                aria-label={`Reject adjustment ${row?.adjustmentNumber}`}
                disabled={isBusy}
                onClick={() => onReject(row)}
              >
                <i className="bi bi-slash-circle" />
              </button>
            )}

            {canManage && isPending && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                title="Cancel adjustment"
                aria-label={`Cancel adjustment ${row?.adjustmentNumber}`}
                disabled={isBusy}
                onClick={() => onCancel(row)}
              >
                <i className="bi bi-x-circle" />
              </button>
            )}

            {canManage && (
              <button
                type="button"
                className="btn btn-outline-danger"
                title={
                  isPosted
                    ? "Posted adjustments are locked and cannot be deleted"
                    : "Delete adjustment"
                }
                aria-label={`Delete adjustment ${row?.adjustmentNumber}`}
                disabled={isBusy || isPosted}
                onClick={() => onDelete(row)}
              >
                <i className="bi bi-trash" />
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default inventoryAdjustmentColumns;
