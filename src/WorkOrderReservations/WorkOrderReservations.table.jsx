import React from "react";

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success text-white",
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
    selector: (row) => row.id,
    sortable: true,
    sortField: "id",
    width: "85px",
  },
  {
    name: "Work Order ID",
    selector: (row) => row.workOrderId,
    sortable: true,
    sortField: "workOrderId",
    width: "145px",
    cell: (row) => row.workOrderNumber ?? row.workOrderId ?? "—",
  },
  {
    name: "Item ID",
    selector: (row) => row.itemId,
    sortable: true,
    sortField: "itemId",
    width: "155px",
    cell: (row) => row.itemNumber ?? row.itemId ?? "—",
  },
  {
    name: "Reserved Qty",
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
    selector: (row) => row.createdAt,
    sortable: true,
    sortField: "createdAt",
    width: "190px",
    cell: (row) => formatDateTime(row.createdAt),
  },
  {
    name: "Updated At",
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
    width: "120px",
    cell: (row) => (
      <button
        type="button"
        className="btn btn-outline-info btn-sm"
        onClick={() => getReservationDetails(row.id)}
      >
        View
      </button>
    ),
  },
];

export default workOrderReservationColumns;