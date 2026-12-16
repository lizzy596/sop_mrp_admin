import authService from "../Auth/auth.service";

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
      field: "itemNumber",
      maxWidth: "150px",
      selector: (row) => (
        <span className="name-text">
          {row?.itemNumber || row?.productNumber || ""}
        </span>
      ),
      sortable: true,
    },
    {
      name: "Item Description",
      field: "itemDescription",
      maxWidth: "250px",
      selector: (row) => (
        <span className="name-text">
          {row?.itemDescription || row?.productDescription || ""}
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
            onClick={() => getBomDetails(row.id)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {(role === "systemAdmin" || row?.role !== "admin") && (
            <button
              type="button"
              className="btn btn-outline-danger"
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
              onClick={() => editBomDetails(row.id)}
            >
              <i className="bi bi-pencil-square"></i>
            </button>
          )}

          {(row?.bomType === "COMPONENT" || row?.bomType === "FINAL") && (
            <button
              type="button"
              className="btn btn-outline-success"
              onClick={() => editBomDetails(row.id)}
            >
              <i className="bi bi-plus-square"></i>
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default bomColumns;