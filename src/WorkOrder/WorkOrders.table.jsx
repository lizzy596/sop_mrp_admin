import authService from "../Auth/auth.service";

const STATUS_BADGE_CLASS = {
  PLANNED: "bg-secondary",
  RELEASED: "bg-info text-dark",
  IN_PROGRESS: "bg-primary",
  ON_HOLD: "bg-warning text-dark",
  COMPLETED: "bg-success",
  CANCELLED: "bg-danger",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const workOrderColumns = (
  getWorkOrderDetails,
  deleteById,
  updateWorkOrderById,
  editWorkOrderDetails,
  setIsEditOpen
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
      name: "Target Item",
      field: "targetItemNumber",
      maxWidth: "190px",
      selector: (row) => (
        <span className="name-text">
          {row?.targetItemNumber ||
            row?.targetItemNumber ||
            (row?.targetItemNumber != null ? `Item #${row.targetItemNumber}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      maxWidth: "145px",
      selector: (row) => {
        const status = row?.status ?? "PLANNED";
        const badgeClass = STATUS_BADGE_CLASS[status] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Quantity",
      field: "quantity",
      maxWidth: "110px",
      selector: (row) => (
        <span className="name-text">{row?.quantity ?? 0}</span>
      ),
      sortable: true,
    },
    {
      name: "Assigned To",
      field: "assignedTo",
      maxWidth: "150px",
      selector: (row) => (
        <span className="name-text">
          {row?.assignedToName ||
            (row?.assignedTo != null ? `${row.assignedToEmail}` : "Unassigned")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Due By",
      field: "dueBy",
      maxWidth: "175px",
      selector: (row) => (
        <span className="name-text">{formatDateTime(row?.dueBy)}</span>
      ),
      sortable: true,
    },
    {
      name: "Created",
      field: "createdAt",
      maxWidth: "175px",
      selector: (row) => (
        <span className="name-text">{formatDateTime(row?.createdAt)}</span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      selector: (row) => {
        const canDelete = role === "systemAdmin" || row?.role !== "admin";
        const canEdit =
          role === "systemAdmin" || role === "admin" || role === "support";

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

            {canDelete && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                title="Delete work order"
                onClick={() => deleteById(row.id)}
              >
                <i className="bi bi-trash"></i>
              </button>
            )}

            {canEdit && (
              <button
                type="button"
                className="btn btn-outline-warning btn-sm"
                title="Edit work order"
                onClick={() => {
                  editWorkOrderDetails(row.id);
                  setIsEditOpen(true);
                }}
              >
                <i className="bi bi-pencil-square"></i>
              </button>
            )}

            {(row?.bomType === "COMPONENT" || row?.bomType === "FINAL") && (
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                title="Create sub-order / action"
                onClick={() => {
                  if (updateWorkOrderById) {
                    updateWorkOrderById(row.id);
                  }
                  editWorkOrderDetails(row.id);
                  setIsEditOpen(true);
                }}
              >
                <i className="bi bi-plus-square"></i>
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default workOrderColumns;