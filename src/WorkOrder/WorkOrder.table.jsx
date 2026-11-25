import authService from '../Auth/auth.service';


const workOrderColumns = (getWorkOrderDetails, deleteById, updateWorkOrderById, editWorkOrderDetails, setIsEditOpen) => {
  const { role } = authService.userValue;
  return [
    {
      name: 'Product Number',
      field: 'productNumber',
      maxWidth: '150px',
      selector: (row) => <span className={"name-text"}>{row?.productNumber}</span>,
      sortable: true,
    },
    {
      name: 'Product Description',
      field: 'productDescription',
      maxWidth: '250px',
      selector: (row) => <span className={"name-text"}>{row?.productDescription}</span>,
      sortable: true,
    },
    {
      field: 'id',
      selector: (row) => {
        return (
          <div className="btn-group" role="group" aria-label="Basic example">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => getWorkOrderDetails(row.id)}
            >
              <i className="bi bi-eye"></i>
            </button>
            {role !== "systemAdmin" ? (
              <>
                {row?.role !== "admin" ? (
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => deleteById(row.id)}
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                ) : null}
              </>
            ) : (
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
                  editWorkOrderDetails(row.id);
                  setIsEditOpen(true);
                }}
              >
                <i className="bi bi-pencil-square"></i>
              </button>
            )}
            {(row.bomType === 'COMPONENT' || row.bomType === 'FINAL') && (
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={() => {
                  editWorkOrderDetails(row.id);
                  setIsEditOpen(true);
                }}
              >
                <i className="bi bi-plus-square"></i>
              </button>
            )}
          </div>
        );
      },
    },
  ];
};

export default workOrderColumns;