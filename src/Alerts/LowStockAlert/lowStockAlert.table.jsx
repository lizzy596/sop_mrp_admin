import authService from "../../Auth/auth.service";

const formatTimestamp = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const formatDateDMY = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const lowStockAlertColumns = (
  getAlertDetails,
  resolveAlertById,
  filterByItem
) => {
  const { role } = authService.userValue || {};
  const canResolve =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Item",
      field: "itemId",
      maxWidth: "200px",
      selector: (row) => (
        <span className="name-text">
          {row?.itemNumber ||
            row?.itemName ||
            (row?.itemId != null ? `Item #${row.itemId}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Notes",
      field: "notes",
      maxWidth: "300px",
      selector: (row) => (
        <span className="name-text">{row?.notes || "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "resolvedAt",
      maxWidth: "140px",
      selector: (row) => {
        const isResolved = Boolean(row?.resolvedAt);
        return (
          <span
            className={`badge ${isResolved ? "bg-success" : "bg-warning text-dark"}`}
          >
            {isResolved ? "Resolved" : "Open"}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Created At",
      field: "createdAt",
      maxWidth: "160px",
      selector: (row) => (
        <span className="name-text">{formatDateDMY(row?.createdAt)}</span>
      ),
      sortable: true,
    },
    {
      name: "Resolved At",
      field: "resolvedAt",
      maxWidth: "200px",
      selector: (row) => (
        <span className="name-text">{formatTimestamp(row?.resolvedAt)}</span>
      ),
      sortable: true,
    },
    {
      field: "id",
      selector: (row) => (
        <div
          className="btn-group"
          role="group"
          aria-label="Low stock alert actions"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View details"
            onClick={() => getAlertDetails(row)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {filterByItem && row?.itemId != null && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Filter by item"
              onClick={() => filterByItem(row.itemId)}
            >
              <i className="bi bi-funnel"></i>
            </button>
          )}

          {canResolve && !row?.resolvedAt && (
            <button
              type="button"
              className="btn btn-outline-success"
              title="Mark resolved"
              onClick={() => resolveAlertById(row.id)}
            >
              <i className="bi bi-check-lg"></i>
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default lowStockAlertColumns;