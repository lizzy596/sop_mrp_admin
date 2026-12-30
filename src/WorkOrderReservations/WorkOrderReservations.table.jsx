const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success text-white",
  ISSUED: "bg-primary text-white",
  RELEASED: "bg-secondary text-white",
  CONSUMED: "bg-info text-dark",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

const workOrderReservationColumns = (getReservationDetails) => [
  {
    name: "ID",
    field: "id",
    selector: (row) => row.id,
    sortable: true,
    sortField: "id",
    width: "85px",
  },
  {
    name: "Work Order",
    field: "workOrderNumber",
    selector: (row) => row.workOrderNumber ?? row.workOrderId,
    sortable: true,
    sortField: "workOrderNumber",
    width: "165px",
    cell: (row) => row.workOrderNumber ?? row.workOrderId ?? "—",
  },
  {
    name: "Item",
    field: "itemNumber",
    selector: (row) => row.itemNumber ?? row.itemId,
    sortable: true,
    sortField: "itemNumber",
    width: "165px",
    cell: (row) => row.itemNumber ?? row.itemId ?? "—",
  },
  {
    name: "Reserved Qty",
    field: "reservedQty",
    selector: (row) => row.reservedQty,
    sortable: true,
    sortField: "reservedQty",
    right: true,
    width: "150px",
    cell: (row) =>
      row.reservedQty != null ? Number(row.reservedQty).toString() : "0",
  },
  {
    name: "Status",
    field: "status",
    selector: (row) => row.status,
    sortable: true,
    sortField: "status",
    width: "135px",
    cell: (row) => (
      <span
        className={`badge rounded-pill ${
          STATUS_BADGE_CLASSES[row.status] ?? "bg-light text-dark"
        }`}
      >
        {row.status ?? "UNKNOWN"}
      </span>
    ),
  },
  {
    name: "Created At",
    field: "createdAt",
    selector: (row) => row.createdAt,
    sortable: true,
    sortField: "createdAt",
    width: "190px",
    cell: (row) => formatDateTime(row.createdAt),
  },
  {
    name: "Updated At",
    field: "updatedAt",
    selector: (row) => row.updatedAt,
    sortable: true,
    sortField: "updatedAt",
    width: "190px",
    cell: (row) => formatDateTime(row.updatedAt),
  },
  {
    name: "Actions",
    ignoreRowClick: true,
    allowOverflow: true,
    button: true,
    width: "110px",
    cell: (row) => (
      <button
        type="button"
        className="btn btn-outline-primary btn-sm"
        title="View reservation details"
        aria-label={`View reservation ${row.id}`}
        onClick={() => getReservationDetails(row)}
      >
        <i className="bi bi-eye" />
      </button>
    ),
  },
];

export default workOrderReservationColumns;
