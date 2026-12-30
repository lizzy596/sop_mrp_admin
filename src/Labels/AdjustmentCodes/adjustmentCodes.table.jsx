const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const adjustmentCodeColumns = (
  setSelectedCode,
  deleteAdjustmentCode,
  isDeleting
) => [
  {
    name: "Code",
    field: "code",
    selector: (row) => <span className="name-text">{row?.code ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Name",
    field: "name",
    selector: (row) => <span className="name-text">{row?.name ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Description",
    field: "description",
    selector: (row) => (
      <span className="name-text">{row?.description || "-"}</span>
    ),
    sortable: true,
  },
  {
    name: "Created At",
    field: "createdAt",
    selector: (row) => (
      <span className="name-text">{formatDate(row?.createdAt)}</span>
    ),
    sortable: true,
  },
  {
    name: "Actions",
    field: "code",
    minWidth: "120px",
    width: "120px",
    selector: (row) => (
      <div
        className="btn-group btn-group-sm flex-nowrap"
        role="group"
        aria-label="Adjustment reason code actions"
      >
        <button
          type="button"
          className="btn btn-outline-primary"
          aria-label={`View adjustment code ${row?.code}`}
          onClick={() => setSelectedCode(row)}
        >
          <i className="bi bi-eye" />
        </button>
        <button
          type="button"
          className="btn btn-outline-danger"
          aria-label={`Delete adjustment code ${row?.code}`}
          disabled={isDeleting}
          onClick={() => deleteAdjustmentCode(row)}
        >
          <i className="bi bi-trash" />
        </button>
      </div>
    ),
  },
];

export default adjustmentCodeColumns;
