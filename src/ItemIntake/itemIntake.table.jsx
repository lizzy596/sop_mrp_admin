import authService from "../Auth/auth.service";

const formatDate = (value) => {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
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
      name: "Quantity",
      field: "quantity",
      width: "125px",
      selector: (row) => (
        <span className="name-text">
          {`${row?.quantity ?? 0} / ${row?.unitOfMeasure ?? "EA"}`}
        </span>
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
      field: "id",
      selector: (row) => (
        <div className="btn-group" role="group" aria-label="Action Buttons">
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