import authService from '../Auth/auth.service';
import { CONSUMPTION_MODE_OPTIONS } from './item.constants';

const getConsumptionModeLabel = (value) =>
  CONSUMPTION_MODE_OPTIONS.find((option) => option.value === value)?.label ??
  value ??
  '-';

const itemColumns = (
  setView,
  deleteById,
  updateItemById,
  setSelectedEditItem,
  setIsEditOpen,
  openAddModal
) => {
  const role = authService.userValue?.role;

  return [
    {
      name: 'Item Number',
      field: 'item_number',
      width: '160px',
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
    {
      name: 'Type',
      field: 'item_type',
      width: '125px',
      selector: (row) => <span className="name-text">{row?.itemType}</span>,
      sortable: true,
    },
    {
      name: 'Qty / UOM',
      field: 'quantity',
      width: '125px',
      selector: (row) => (
        <span className="name-text">
          {row?.quantity ?? 0}/{row?.unitOfMeasure ?? 'EA'}
        </span>
      ),
      sortable: true,
    },

    {
      name: 'Reserved',
      field: 'reservedTotal',
      width: '105px',
      selector: (row) => {
        const quantity = Number(row?.quantity ?? 0);
        const reserved = Number(row?.reservedTotal ?? 0);
        const isOverReserved = reserved > quantity;

        return (
          <span className={`name-text fw-bold ${isOverReserved ? 'text-danger' : 'text-success'}`}>
            {reserved}
          </span>
        );
      },
      sortable: false,
    },
    {
      name: 'Alloc Qty / UOA',
      field: 'unit_of_allocation',
      width: '145px',
      selector: (row) => (
        <span className="name-text">
          {row?.allocationQuantity ?? '-'}/{row?.unitOfAllocation ?? '-'}
        </span>
      ),
      sortable: true,
    },

    {
      name: 'Tracked By',
      field: 'tracked_by',
      width: '125px',
      selector: (row) => <span className="name-text">{row?.trackedBy ?? 'UNTRACKED'}</span>,
      sortable: true,
    },
    {
      name: 'Expiry',
      field: 'has_expiry',
      width: '95px',
      selector: (row) => (
        <span className="name-text">{row?.hasExpiry ? 'Yes' : 'No'}</span>
      ),
      sortable: true,
    },
    {
      name: 'Consumption Mode',
      field: 'consumption_mode',
      width: '165px',
      selector: (row) => (
        <span className="name-text">
          {getConsumptionModeLabel(row?.consumptionMode)}
        </span>
      ),
      sortable: true,
    },
    {
      name: 'Allocated',
      field: 'is_allocated',
      width: '105px',
      selector: (row) => (
        <span className="name-text">{row?.isAllocated ? 'Yes' : 'No'}</span>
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
      ),
    },
    {
      name: 'Item Number',
      field: 'item_number',
      width: '160px',
      selector: (row) => <span className="name-text">{row?.itemNumber}</span>,
      sortable: true,
    },
  ];
};

export default itemColumns;