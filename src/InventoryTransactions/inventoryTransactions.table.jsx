const TXN_TYPE_BADGE = {
  PURCHASE_RECEIPT: "bg-success",
  WORK_ORDER_CONSUMPTION: "bg-primary",
  ADJUSTMENT: "bg-warning text-dark",
  TRANSFER_IN: "bg-info text-dark",
  TRANSFER_OUT: "bg-secondary",
  SCRAP: "bg-danger",
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const formatDelta = (value, uom) => {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  const formatted = Number.isFinite(num)
    ? `${num > 0 ? "+" : ""}${num}`
    : String(value);
  return uom ? `${formatted} ${uom}` : formatted;
};

const inventoryTransactionColumns = (
  setSelectedTransaction,
  itemLookup = {},
  userLookup = {}
) => [
  {
    name: "Occurred At",
    field: "occurredAt",
    minWidth: "170px",
    selector: (row) => (
      <span className="name-text">{formatDateTime(row?.occurredAt)}</span>
    ),
    sortable: true,
  },
  {
    name: "Type",
    field: "transactionTypeCode",
    minWidth: "175px",
    selector: (row) => {
      const code = row?.transactionTypeCode ?? "—";
      const badgeClass = TXN_TYPE_BADGE[code] || "bg-secondary";
      return <span className={`badge ${badgeClass}`}>{code}</span>;
    },
    sortable: true,
  },
  {
    name: "Item",
    field: "itemId",
    minWidth: "155px",
    selector: (row) => (
      <span className="name-text">
        {row?.itemId != null
          ? itemLookup[row.itemId] || `Item #${row.itemId}`
          : "—"}
      </span>
    ),
    sortable: true,
  },
  {
    name: "Qty Delta",
    field: "quantityDelta",
    minWidth: "145px",
    selector: (row) => {
      const delta = Number(row?.quantityDelta);
      const colorClass =
        Number.isFinite(delta) && delta > 0
          ? "text-success fw-semibold"
          : Number.isFinite(delta) && delta < 0
            ? "text-danger fw-semibold"
            : "";

      return (
        <div>
          <span className={colorClass}>
            {formatDelta(row?.quantityDelta, row?.unitOfMeasure)}
          </span>
          {row?.allocationQuantityDelta != null && (
            <small className="text-muted d-block">
              {formatDelta(
                row.allocationQuantityDelta,
                row.allocationUnitOfMeasure
              )}
            </small>
          )}
        </div>
      );
    },
    sortable: true,
  },
  {
    name: "Source",
    field: "sourceDocumentType",
    minWidth: "200px",
    selector: (row) => (
      <span className="name-text">
        {row?.sourceDocumentType
          ? `${row.sourceDocumentType} #${row?.sourceDocumentId ?? ""}`
          : "—"}
        {row?.sourceEvent ? ` (${row.sourceEvent})` : ""}
      </span>
    ),
    sortable: true,
  },
  {
    name: "Lot / Serial",
    field: "lotNumber",
    minWidth: "160px",
    selector: (row) => {
      if (!row?.lotNumber && !row?.serialNumber) return "—";
      return (
        <div className="d-flex flex-wrap gap-1">
          {row?.lotNumber && (
            <span className="badge bg-light text-dark border">
              Lot: {row.lotNumber}
            </span>
          )}
          {row?.serialNumber && (
            <span className="badge bg-light text-dark border">
              SN: {row.serialNumber}
            </span>
          )}
        </div>
      );
    },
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
    width: "90px",
    minWidth: "90px",
    selector: (row) => (
      <button
        type="button"
        className="btn btn-outline-primary btn-sm"
        title="View transaction details"
        aria-label={`View transaction ${row?.id}`}
        onClick={() => setSelectedTransaction(row)}
      >
        <i className="bi bi-eye" />
      </button>
    ),
  },
];

export default inventoryTransactionColumns;
