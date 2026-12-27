import authService from "../Auth/auth.service";

const formatDate = (value) => {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

const hasValue = (value) => value !== undefined && value !== null;

const resolveReceivedDisplay = (row) => {
  const qty = hasValue(row?.receivedQuantity) ? row.receivedQuantity : row?.quantity ?? 0;
  const uom = row?.receivedUnitOfMeasure || row?.unitOfMeasure || "EA";
  return `${qty} / ${uom}`;
};

const resolveConsumableDisplay = (row) => {
  const qty = hasValue(row?.consumableQuantity)
    ? row.consumableQuantity
    : hasValue(row?.listedQuantity)
      ? row.listedQuantity
      : hasValue(row?.receivedQuantity)
        ? row.receivedQuantity
        : row?.quantity ?? 0;
  const uom =
    row?.consumableUnitOfMeasure ||
    row?.listedUnitOfMeasure ||
    row?.receivedUnitOfMeasure ||
    row?.unitOfMeasure ||
    "EA";
  return `${qty} / ${uom}`;
};

const resolveAccountingDisplay = (row) => {
  const hasQty = hasValue(row?.accountingQuantity);
  const uom = row?.accountingUnitOfMeasure;
  if (!hasQty && !uom) {
    return "-";
  }
  return `${hasQty ? row.accountingQuantity : "-"} / ${uom || "-"}`;
};

const itemIntakeColumns = (setView, deleteById, setSelectedEditItem, setIsEditOpen) => {
  const role = authService.userValue?.role;

  return [
    {
      name: "Item Number",
      field: "item_number",
      width: "135px",
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
    {
      name: "Received",
      field: "received_quantity",
      width: "135px",
      selector: (row) => (
        <span className="name-text">{resolveReceivedDisplay(row)}</span>
      ),
      sortable: true,
    },
    {
      name: "Consumable",
      field: "consumable_quantity",
      width: "145px",
      selector: (row) => (
        <span className="name-text">{resolveConsumableDisplay(row)}</span>
      ),
      sortable: true,
    },
    {
      name: "Accounting",
      field: "accounting_quantity",
      width: "145px",
      selector: (row) => (
        <span className="name-text">{resolveAccountingDisplay(row)}</span>
      ),
      sortable: true,
    },
    {
      name: "Status",
      field: "status",
      width: "130px",
      selector: (row) => <span className="name-text">{row?.status ?? "AVAILABLE"}</span>,
      sortable: true,
    },
    {
      name: "Lot #",
      field: "lot_number",
      width: "120px",
      selector: (row) => row?.lotNumber || "-",
      sortable: true,
    },
    {
      name: "Serial #",
      field: "serial_number",
      width: "130px",
      selector: (row) => row?.serialNumber || "-",
      sortable: true,
    },
    {
      name: "Expiration",
      field: "expiration_date",
      width: "125px",
      selector: (row) => formatDate(row?.expirationDate),
      sortable: true,
    },
    {
      name: "Created",
      field: "created_at",
      width: "125px",
      selector: (row) => formatDate(row?.createdAt),
      sortable: true,
    },
    {
      name: "Notes",
      field: "notes",
      maxWidth: "240px",
      selector: (row) => row?.notes || row?.description || "-",
      sortable: true,
    },
    {
      name: "Actions",
      field: "id",
      minWidth: "135px",
      width: "135px",
      selector: (row) => (
        <div
          className="btn-group btn-group-sm flex-nowrap"
          role="group"
          aria-label="Action Buttons"
        >
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => setView(row)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {(role === "systemAdmin" || role === "admin") && (
            <button
              type="button"
              className="btn btn-outline-danger"
              onClick={() => deleteById(row.id)}
            >
              <i className="bi bi-trash"></i>
            </button>
          )}

          {(role === "systemAdmin" || role === "admin" || role === "support") && (
            <button
              type="button"
              className="btn btn-outline-warning"
              onClick={() => {
                setSelectedEditItem(row);
                setIsEditOpen(true);
              }}
            >
              <i className="bi bi-pencil-square"></i>
            </button>
          )}
        </div>
      ),
    },
        {
      name: "Item Number",
      field: "item_number",
      width: "135px",
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
  ];
};

export default itemIntakeColumns;