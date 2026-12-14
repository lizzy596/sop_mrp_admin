import authService from '../Auth/auth.service';

const itemColumns = (
  setView,
  deleteById,
  updateItemById,
  setSelectedEditItem,
  setIsEditOpen,
  openAddModal
) => {
  const { role } = authService.userValue;

  return [
    {
      name: 'Item Number',
      field: 'itemNumber',
      width: '130px',
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
    {
      name: 'Item Type',
      field: 'itemType',
      width: '130px',
      selector: (row) => <span className="name-text">{row?.itemType}</span>,
      sortable: true,
    },
    {
      name: 'Quantity',
      field: 'quantity',
      width: '105px',
      selector: (row) => <span className="name-text">{row?.quantity ?? 0}</span>,
      sortable: true,
    },
    {
      name: 'UOM',
      field: 'unitOfMeasure',
      width: '95px',
      selector: (row) => <span className="name-text">{row?.unitOfMeasure ?? 'EA'}</span>,
      sortable: true,
    },
    {
      name: 'Tracked By',
      field: 'trackedBy',
      width: '125px',
      selector: (row) => <span className="name-text">{row?.trackedBy ?? 'UNTRACKED'}</span>,
      sortable: true,
    },
    // {
    //   name: 'Safety Stock',
    //   field: 'safetyStock',
    //   width: '125px',
    //   selector: (row) => <span className="name-text">{row?.safetyStock ?? 5}</span>,
    //   sortable: true,
    // },
    {
      name: 'Expiry',
      field: 'hasExpiry',
      width: '95px',
      selector: (row) => (
        <span className="name-text">{row?.hasExpiry ? 'Yes' : 'No'}</span>
      ),
      sortable: true,
    },
    {
      name: 'Description',
      field: 'description',
      maxWidth: '300px',
      selector: (row) => row?.description || '-',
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
            {(role === 'systemAdmin' || row?.role !== 'admin') && (
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={() => deleteById(row.id)}
              >
                <i className="bi bi-trash"></i>
              </button>
            )}

            {/* Edit Button */}
            {(role === 'systemAdmin' || role === 'admin' || role === 'support') && (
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

            {/* Optional Add to BOM Button */}
            {typeof openAddModal === 'function' && (
              <button
                type="button"
                className="btn btn-outline-success"
                onClick={() => openAddModal(row)}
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