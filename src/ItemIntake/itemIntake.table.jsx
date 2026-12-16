import authService from "../Auth/auth.service";

const formatDate = (value) => {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

const resolveReceivedDisplay = (row) => {
  const qty =
    row?.receivedQuantity !== undefined && row?.receivedQuantity !== null
      ? row.receivedQuantity
      : row?.quantity ?? 0;
  const uom = row?.receivedUnitOfMeasure || row?.unitOfMeasure || "EA";
  return `${qty} / ${uom}`;
};

const resolveListedDisplay = (row) => {
  const qty =
    row?.listedQuantity !== undefined && row?.listedQuantity !== null
      ? row.listedQuantity
      : row?.receivedQuantity !== undefined && row?.receivedQuantity !== null
        ? row.receivedQuantity
        : row?.quantity ?? 0;
  const uom =
    row?.listedUnitOfMeasure ||
    row?.receivedUnitOfMeasure ||
    row?.unitOfMeasure ||
    "EA";
  return `${qty} / ${uom}`;
};

const itemIntakeColumns = (setView, deleteById, setSelectedEditItem, setIsEditOpen) => {
  const { role } = authService.userValue || {};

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
      name: "Listed",
      field: "listed_quantity",
      width: "135px",
      selector: (row) => (
        <span className="name-text">{resolveListedDisplay(row)}</span>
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
  ];
};

export default itemIntakeColumns;