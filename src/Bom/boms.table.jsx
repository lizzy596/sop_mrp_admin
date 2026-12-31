import authService from "../Auth/auth.service";

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success",
  DRAFT: "bg-warning text-dark",
  ARCHIVED: "bg-secondary",
};

const formatDate = (value) => {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString();
};

const bomColumns = (
  getBomDetails,
  deleteById,
  updateBomById,
  editBomDetails
) => {
  const role = authService.userValue?.role;

  return [
    {
      name: "Item Number",
      field: "item_id",
      maxWidth: "180px",
      selector: (row) => (
        <span className="name-text">
          {row?.itemNumber || row?.productNumber || ""}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "revisionStatus",
      width: "120px",
      selector: (row) => {
        const status = row?.revisionStatus || row?.status;
        if (!status) {
          return <span className="text-muted">-</span>;
        }
        const badgeClass =
          STATUS_BADGE_CLASSES[String(status).toUpperCase()] || "bg-secondary";
        return <span className={`badge ${badgeClass}`}>{status}</span>;
      },
      sortable: false,
    },
    {
      name: "Assembly Notes",
      field: "assembly_notes",
      maxWidth: "320px",
      selector: (row) => (
        <span className="name-text">{row?.assemblyNotes || "-"}</span>
      ),
      sortable: true,
    },
    {
      name: "Updated",
      field: "updated_at",
      width: "130px",
      selector: (row) => (
        <span className="name-text">
          {formatDate(row?.updatedAt || row?.createdAt)}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "160px",
      width: "160px",
      selector: (row) => (
        <div
          className="btn-group btn-group-sm flex-nowrap"
          role="group"
          aria-label="BOM Action Buttons"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            title="View BOM & Revisions"
            onClick={() => getBomDetails(row.id)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {(role === "systemAdmin" || row?.role !== "admin") && (
            <button
              type="button"
              className="btn btn-outline-danger"
              title="Delete BOM"
              onClick={() => deleteById(row.id)}
            >
              <i className="bi bi-trash"></i>
            </button>
          )}

          {(role === "systemAdmin" ||
            role === "admin" ||
            role === "support") && (
            <button
              type="button"
              className="btn btn-outline-warning"
              title="Edit BOM & Revisions"
              onClick={() => editBomDetails(row.id)}
            >
              <i className="bi bi-pencil-square"></i>
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default bomColumns;
