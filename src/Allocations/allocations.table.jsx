import authService from '../Auth/auth.service';

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const allocationColumns = (
  setView,
  returnAllocationById,
  scrapAllocationById
) => {
  const role = authService.userValue?.role;
  const canTransition =
    role === 'systemAdmin' || role === 'admin' || role === 'support';

  return [
    // {
    //   name: 'ID',
    //   field: 'id',
    //   width: '80px',
    //   selector: (row) => <span className="name-text">{row?.id}</span>,
    //   sortable: true,
    // },
    {
      name: 'Item Number',
      field: 'itemNumber',
      width: '160px',
      selector: (row) => <span className="name-text">{row?.itemNumber ?? '-'}</span>,
      sortable: false,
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
      name: 'Allocation Type',
      field: 'allocationType',
      width: '130px',
      selector: (row) => <span className="name-text">{row?.allocationType || '-'}</span>,
      sortable: true,
    },
    {
      name: 'Checked Out At',
      field: 'checkedOutAt',
      minWidth: '170px',
      selector: (row) => formatDateTime(row?.checkedOutAt),
      sortable: true,
    },
    {
      name: 'Returned At',
      field: 'returnedAt',
      minWidth: '170px',
      selector: (row) => formatDateTime(row?.returnedAt),
      sortable: true,
    },
    // {
    //   name: 'Consumable Qty',
    //   field: 'consumableQuantity',
    //   width: '135px',
    //   selector: (row) => (
    //     <span className="name-text">{row?.consumableQuantity ?? 0}</span>
    //   ),
    //   sortable: true,
    // },
    // {
    //   name: 'Consumable UOM',
    //   field: 'consumableUnitOfMeasure',
    //   width: '140px',
    //   selector: (row) => (
    //     <span className="name-text">{row?.consumableUnitOfMeasure || '-'}</span>
    //   ),
    //   sortable: true,
    // },
    {
      name: 'Accounting Qty',
      field: 'accountingQuantity',
      width: '135px',
      selector: (row) => {
        const qty = row?.accountingQuantity;
        const uom = row?.accountingUnitOfMeasure;

        return (
          <span className="name-text">
            {qty != null ? (uom ? `${qty}/${uom}` : qty) : '-'}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: 'Lot Number',
      field: 'lotNumbers',
      minWidth: '150px',
      selector: (row) => row?.lotNumbers?.join(', ') || '-',
      sortable: false,
    },
    {
      name: 'Serial Number',
      field: 'serialNumbers',
      minWidth: '150px',
      selector: (row) => row?.serialNumbers?.join(', ') || '-',
      sortable: false,
    },
    // {
    //   name: 'Work Order',
    //   field: 'workOrderId',
    //   width: '115px',
    //   selector: (row) => <span className="name-text">{row?.workOrderId ?? '-'}</span>,
    //   sortable: true,
    // },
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
    // {
    //   name: 'Notes',
    //   field: 'notes',
    //   maxWidth: '280px',
    //   selector: (row) => row?.notes || '-',
    //   sortable: true,
    // },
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

          {canTransition && row?.allocationType === 'CHECKED_OUT' && (
            <button
              type="button"
              className="btn btn-outline-success"
              aria-label="Return allocation"
              title="Return allocation"
              onClick={() => returnAllocationById(row.id)}
            >
              <i className="bi bi-arrow-return-left"></i>
            </button>
          )}

          {canTransition && row?.allocationType === 'CHECKED_OUT' && (
            <button
              type="button"
              className="btn btn-outline-danger"
              aria-label="Scrap allocation"
              title="Scrap allocation"
              onClick={() => scrapAllocationById(row.id)}
            >
              <i className="bi bi-trash"></i>
            </button>
          )}
        </div>
      ),
    },
  ];
};

export default allocationColumns;