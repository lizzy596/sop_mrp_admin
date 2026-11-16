import authService from '../Auth/auth.service';

const itemColumns = (setView, deleteById, updateItemById, setSelectedEditItem, setIsEditOpen, openAddModal) => {
  const { role } = authService.userValue;
  
  return [
    {
      name: 'Item Number',
      field: 'itemNumber',
      maxWidth: '50px',
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
    {
      name: 'Quantity',
      field: 'quantity',
      maxWidth: '20px',
      selector: (row) => <span className="name-text">{row?.quantity}</span>,
      sortable: true,
    },
    {
      name: 'Item Type',
      field: 'itemType',
      maxWidth: '150px',
      selector: (row) => <span className="name-text">{row?.itemType}</span>,
      sortable: true,
    },
    {
      name: 'Description',
      field: 'description',
      maxWidth: '350px',
      selector: (row) => row?.description,
      sortable: true,
    },
    {
      field: 'id',
      selector: (row) => {
        return (
          <div className="btn-group" role="group" aria-label="Action Buttons">
            {/* View Button */}
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => setView(row)}
            >
              <i className="bi bi-eye"></i>
            </button>

            {/* Delete Button */}
            {role !== "systemAdmin" ? (
              row?.role !== "admin" && (
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={() => deleteById(row.id)}
                >
                  <i className="bi bi-trash"></i>
                </button>
              )
            ) : (
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={() => deleteById(row.id)}
              >
                <i className="bi bi-trash"></i>
              </button>
            )}

            {/* Edit Button */}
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

            {/* Add to BOM Button (Plus-Square) */}
            {(row?.itemType === 'BASE' || row?.itemType === 'COMPONENT') && (
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={() => openAddModal(row)} // ✅ Triggers AddItemtoBomModal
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

export default itemColumns;