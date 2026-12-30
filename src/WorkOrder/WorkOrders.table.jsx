import authService from "../Auth/auth.service";

const STATUS_BADGE_CLASS = {
  RELEASED: "bg-info text-light",
  IN_PROGRESS: "bg-primary",
  ON_HOLD: "bg-warning text-dark",
  COMPLETED: "bg-success",
  CANCELLED: "bg-danger",
};

const PRIORITY_BADGE_CLASS = {
  LOW: "bg-light text-dark border",
  NORMAL: "bg-secondary",
  HIGH: "bg-warning text-dark",
  URGENT: "bg-danger",
};

const TERMINAL_STATUSES = new Set(["COMPLETED", "CANCELLED"]);

const pad2 = (num) => String(num).padStart(2, "0");

const formatDueDate = (value) => {
  if (!value) return "—";

  // Handle ISO calendar date strings like "2026-12-15" without local timezone shift
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (isoDateMatch) {
    const [, year, month, day] = isoDateMatch;
    return `${month}-${day}-${year.slice(-2)}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const day = pad2(date.getUTCDate());
  const month = pad2(date.getUTCMonth() + 1);
  const year = String(date.getUTCFullYear()).slice(-2);
  return `${month}-${day}-${year}`;
};

const workOrderColumns = (
  getWorkOrderDetails,
  deleteById,
  editWorkOrderDetails,
  isDeleting = false
) => {
  const { role } = authService.userValue || {};

  return [
    {
      name: "Work Order #",
      field: "workOrderNumber",
      maxWidth: "160px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {row?.workOrderNumber ?? "—"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Type",
      field: "workOrderType",
      maxWidth: "110px",
      selector: (row) => (
        <span className="badge bg-light text-dark border">
          {row?.workOrderType ?? "BUILD"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Target Item",
      field: "targetItemId",
      maxWidth: "175px",
      selector: (row) => (
        <span className="name-text">
          {row?.targetItemNumber ||
            (row?.targetItemId != null ? `Item #${row.targetItemId}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      maxWidth: "135px",
      selector: (row) => {
        const status = row?.status ?? "RELEASED";
        const badgeClass = STATUS_BADGE_CLASS[status] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Priority",
      field: "priority",
      maxWidth: "105px",
      selector: (row) => {
        const priority = row?.priority ?? "NORMAL";
        const badgeClass = PRIORITY_BADGE_CLASS[priority] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{priority}</span>;
      },
      sortable: true,
    },
    {
      name: "QTY",
      field: "quantity",
      maxWidth: "130px",
      selector: (row) => {
        const done = row?.completedQuantity ?? 0;
        const scrapped = row?.scrappedQuantity ?? 0;
        const total = row?.quantity ?? 0;
        return (
          <div className="d-flex align-items-center gap-1 flex-wrap">
            <span className="name-text">
              {done > 0 || scrapped > 0 ? `${done}/${total}` : total}
            </span>
            {scrapped > 0 && (
              <span
                className="badge bg-danger-subtle text-danger border border-danger-subtle"
                title={`Scrapped: ${scrapped}`}
              >
                -{scrapped}
              </span>
            )}
          </div>
        );
      },
      sortable: true,
    },
    {
      name: "Issues",
      field: "issues",
      maxWidth: "85px",
      selector: (row) => {
        const count = Number(row?.issues ?? 0);
        return count > 0 ? (
          <span className="badge bg-danger" title={`${count} open fulfillment issue(s)`}>
            {count}
          </span>
        ) : (
          <span className="text-muted">0</span>
        );
      },
      sortable: true,
    },
    {
      name: "Assigned To",
      field: "assignedTo",
      maxWidth: "160px",
      selector: (row) => (
        <span className="name-text">
          {row?.assignedToName ||
            row?.assignedToEmail ||
            (row?.assignedTo != null ? `User #${row.assignedTo}` : "Unassigned")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Due By",
      field: "dueBy",
      maxWidth: "110px",
      selector: (row) => (
        <span className="name-text">{formatDueDate(row?.dueBy)}</span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "135px",
      selector: (row) => {
        const status = String(row?.status ?? "").toUpperCase();
        const isTerminal = TERMINAL_STATUSES.has(status);
        const canDeleteRole = role === "systemAdmin" || role === "admin" || role === "support";
        const canDelete = canDeleteRole && status === "RELEASED";
        const canEdit =
          (role === "systemAdmin" || role === "admin" || role === "support") &&
          !isTerminal;

        return (
          <div className="btn-group" role="group" aria-label="Work order actions">
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              title="View details"
              onClick={() => getWorkOrderDetails(row.id)}
            >
              <i className="bi bi-eye"></i>
            </button>

            {(role === "systemAdmin" || role === "admin" || role === "support") && (
              <button
                type="button"
                className="btn btn-outline-warning btn-sm"
                title={
                  isTerminal
                    ? `${status} work orders cannot be edited`
                    : "Edit work order"
                }
                disabled={!canEdit}
                onClick={() => editWorkOrderDetails(row.id)}
              >
                <i className="bi bi-pencil-square"></i>
              </button>
            )}

            {canDeleteRole && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                title={
                  status === "RELEASED"
                    ? "Delete work order"
                    : "Only RELEASED work orders can be deleted"
                }
                disabled={!canDelete || isDeleting}
                onClick={() => deleteById(row)}
              >
                <i className="bi bi-trash"></i>
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default workOrderColumns;
