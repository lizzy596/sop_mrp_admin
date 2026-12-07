import authService from "../../Auth/auth.service";

const formatTimestamp = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const fulfillmentIssueColumns = (
  getIssueDetails,
  resolveIssueById,
  filterByWorkOrder
) => {
  const { role } = authService.userValue || {};
  const canResolve =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Work Order",
      field: "work_order_id",
      maxWidth: "140px",
      selector: (row) => (
        <span className="name-text">#{row?.workOrderId ?? "—"}</span>
      ),
      sortable: true,
    },
    {
      name: "Item",
      field: "item_number",
      maxWidth: "180px",
      selector: (row) => (
        <span className="name-text">
          {row?.itemNumber || (row?.itemId ? `Item #${row.itemId}` : "—")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Shortage Qty",
      field: "shortage_qty",
      maxWidth: "140px",
      selector: (row) => (
        <span className="fw-semibold">{row?.shortageQuantity ?? 0}</span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "resolved_at",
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
      field: "created_at",
      maxWidth: "200px",
      selector: (row) => (
        <span className="name-text">{formatTimestamp(row?.createdAt)}</span>
      ),
      sortable: true,
    },
    {
      field: "id",
      selector: (row) => (
        <div className="btn-group" role="group" aria-label="Fulfillment issue actions">
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View details"
            onClick={() => getIssueDetails(row.id)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {filterByWorkOrder && row?.workOrderId != null && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              title="Filter by work order"
              onClick={() => filterByWorkOrder(row.workOrderId)}
            >
              <i className="bi bi-funnel"></i>
            </button>
          )}

          {canResolve && !row?.resolvedAt && (
            <button
              type="button"
              className="btn btn-outline-success"
              title="Mark resolved"
              onClick={() => resolveIssueById(row.id)}
            >
              <i className="bi bi-check-lg"></i>
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default fulfillmentIssueColumns;