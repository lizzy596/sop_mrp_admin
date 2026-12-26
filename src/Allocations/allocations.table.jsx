import authService from '../Auth/auth.service';

const allocationColumns = (
  setView,
  deleteById,
  updateAllocationById,
  setSelectedEditItem,
  setIsEditOpen,
  openAddModal
) => {
  const role = authService.userValue?.role;

  return [
    {
      name: 'ID',
      field: 'id',
      width: '80px',
      selector: (row) => <span className="name-text">{row?.id}</span>,
      sortable: true,
    },
    {
      name: 'Item ID',
      field: 'itemId',
      width: '100px',
      selector: (row) => <span className="name-text">{row?.itemId}</span>,
      sortable: true,
    },
    {
      name: 'Assigned To',
      field: 'assignedToEmail',
      minWidth: '180px',
      selector: (row) => (
        <span className="name-text">
          {row?.assignedToEmail || row?.assignedToUserId || '-'}
        </span>
      ),
      sortable: true,
    },
    {
      name: 'Movement',
      field: 'movementType',
      width: '130px',
      selector: (row) => <span className="name-text">{row?.movementType || '-'}</span>,
      sortable: true,
    },
    {
      name: 'Consumable Qty',
      field: 'consumableQuantity',
      width: '135px',
      selector: (row) => (
        <span className="name-text">{row?.consumableQuantity ?? 0}</span>
      ),
      sortable: true,
    },
    {
      name: 'Consumable UOM',
      field: 'consumableUnitOfMeasure',
      width: '140px',
      selector: (row) => (
        <span className="name-text">{row?.consumableUnitOfMeasure || '-'}</span>
      ),
      sortable: true,
    },
    {
      name: 'Accounting Qty',
      field: 'accountingQuantity',
      width: '135px',
      selector: (row) => (
        <span className="name-text">{row?.accountingQuantity ?? '-'}</span>
      ),
      sortable: true,
    },
    {
      name: 'Accounting UOM',
      field: 'accountingUnitOfMeasure',
      width: '140px',
      selector: (row) => (
        <span className="name-text">{row?.accountingUnitOfMeasure || '-'}</span>
      ),
      sortable: true,
    },
    {
      name: 'Status',
      field: 'status',
      width: '125px',
      selector: (row) => <span className="name-text">{row?.status || '-'}</span>,
      sortable: true,
    },
    {
      name: 'Work Order',
      field: 'workOrderId',
      width: '115px',
      selector: (row) => <span className="name-text">{row?.workOrderId ?? '-'}</span>,
      sortable: true,
    },
    {
      name: 'Issued By',
      field: 'issuedByEmail',
      minWidth: '170px',
      selector: (row) => (
        <span className="name-text">
          {row?.issuedByEmail || row?.issuedByUserId || '-'}
        </span>
      ),
      sortable: true,
    },
    {
      name: 'Notes',
      field: 'notes',
      maxWidth: '280px',
      selector: (row) => row?.notes || '-',
      sortable: true,
    },
    {
      name: 'Actions',
      field: 'id',
      minWidth: '150px',
      width: '150px',
      selector: (row) => (
        <div className="btn-group btn-group-sm flex-nowrap" role="group" aria-label="Action Buttons">
          {/* View Button */}
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => setView(row)}
          >
            <i className="bi bi-eye"></i>
          </button>

          {/* Delete Button */}
          {(role === 'systemAdmin' || role === 'admin') && (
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

          {/* Optional Quick Action / Follow-up Button */}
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
      ),
    },
  ];
};

export default allocationColumns;