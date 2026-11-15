import authService from '../Auth/auth.service';

const accessColor = {
  admin: 'text-primary text-uppercase',
  bom: 'text-black text-uppercase',
  systemAdmin: 'text-danger text-uppercase',
  fecAdmin: 'text-info text-uppercase',
  fecOperator: 'text-warning text-uppercase',
  support: 'text-primary text-uppercase',
};

const bomColumns = (setView, deleteById, updateBomById, setSelectedEditBom, setIsEditOpen) => {
  const { role } = authService.userValue;
  return [
    {
      name: 'Product Id',
      field: 'parentItemId',
      maxWidth: '50px',
      selector: (row) => <span className={"name-text"}>{row?.parentItemId}</span>,
      sortable: true,
    },
    {
      name: 'Part Id',
      field: 'childItemId',
      maxWidth: '50px',
      selector: (row) => <span className={"name-text"}>{row?.childItemId}</span>,
      sortable: true,
    },
     {
      name: 'Quantity',
      field: 'quantity',
      maxWidth: '150px',
      selector: (row) => <span className={"name-text"}>{row?.bomType}</span>,
      sortable: true,
    },
    {
      name: 'Description',
      field: 'description',
      selector: (row) => row.description,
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
              onClick={() => setView(row)}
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
                  setSelectedEditBom(row);
                  setIsEditOpen(true);
                }}
              >
                <i className="bi bi-pencil-square"></i>
              </button>
            )}
              {(row.bomType === 'SUB_ASSEMBLY' || row.bomType === 'FINISHED_GOOD' ) && (
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={() => {
                  setSelectedEditBom(row);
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

export default bomColumns;