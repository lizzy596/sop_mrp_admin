import authService from "../Auth/auth.service";

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success",
  DRAFT: "bg-warning text-dark",
  ARCHIVED: "bg-secondary",
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const bomRevisionColumns = (viewRevisionDetails, editRevisionDetails) => {
  const role = authService.userValue?.role;
  const canEditRole =
    role === "systemAdmin" || role === "admin" || role === "support";

  return [
    {
      name: "Rev #",
      field: "revisionNumber",
      width: "90px",
      selector: (row) => (
        <span className="name-text fw-semibold">
          {row?.revisionNumber != null ? `#${row.revisionNumber}` : "-"}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Rev Code",
      field: "revisionCode",
      width: "115px",
      selector: (row) => (
        <span className="name-text">{row?.revisionCode || "-"}</span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      width: "120px",
      selector: (row) => {
        const status = row?.status;
        if (!status) return <span className="text-muted">-</span>;
        const badgeClass =
          STATUS_BADGE_CLASSES[String(status).toUpperCase()] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: true,
    },
    {
      name: "Change Summary",
      field: "changeSummary",
      minWidth: "220px",
      selector: (row) => (
        <span className="name-text">{row?.changeSummary || "-"}</span>
      ),
      sortable: true,
    },
    {
      name: "Created By",
      field: "createdByEmail",
      minWidth: "170px",
      selector: (row) => (
        <span className="name-text">
          {row?.createdByEmail ||
            (row?.createdBy != null ? `User #${row.createdBy}` : "-")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Activated By",
      field: "activatedByEmail",
      minWidth: "170px",
      selector: (row) => (
        <span className="name-text">
          {row?.activatedByEmail ||
            (row?.activatedBy != null ? `User #${row.activatedBy}` : "-")}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Created At",
      field: "createdAt",
      minWidth: "165px",
      selector: (row) => (
        <span className="name-text">{formatDateTime(row?.createdAt)}</span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      width: "120px",
      minWidth: "120px",
      selector: (row) => {
        const isDraft = String(row?.status ?? "").toUpperCase() === "DRAFT";

        return (
          <div
            className="btn-group btn-group-sm flex-nowrap"
            role="group"
            aria-label="BOM Revision Actions"
          >
            <button
              type="button"
              className="btn btn-outline-primary"
              title="View Revision Details"
              aria-label={`View revision ${row?.revisionCode || row?.revisionNumber}`}
              onClick={() => viewRevisionDetails(row)}
            >
              <i className="bi bi-eye"></i>
            </button>

            {canEditRole && isDraft && (
              <button
                type="button"
                className="btn btn-outline-warning"
                title="Edit Draft Revision"
                aria-label={`Edit draft revision ${row?.revisionCode || row?.revisionNumber}`}
                onClick={() => editRevisionDetails(row)}
              >
                <i className="bi bi-pencil-square"></i>
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default bomRevisionColumns;
