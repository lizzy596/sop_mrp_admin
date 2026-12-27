const itemUnitConversionColumns = (
  setSelectedConversion,
  setSelectedEditConversion,
  deleteConversion,
  isDeleting
) => [
  {
    name: "Item Number",
    field: "itemNumber",
    selector: (row) => <span className="name-text">{row?.itemNumber ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Description",
    field: "description",
    selector: (row) => <span className="name-text">{row?.description ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Accounting UOM",
    field: "accountingUom",
    selector: (row) => <span className="name-text">{row?.accountingUom ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Consumable UOM",
    field: "consumableUom",
    selector: (row) => <span className="name-text">{row?.consumableUom ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Conversion Rate",
    field: "conversionRate",
    selector: (row) => <span className="name-text">{row?.conversionRate ?? "-"}</span>,
    sortable: true,
  },
  {
    name: "Actions",
    field: "id",
    minWidth: "150px",
    width: "150px",
    selector: (row) => (
      <div
        className="btn-group btn-group-sm flex-nowrap"
        role="group"
        aria-label="Conversion actions"
      >
        <button
          type="button"
          className="btn btn-outline-primary"
          aria-label={`View conversion for ${row?.itemNumber}`}
          onClick={() => setSelectedConversion(row)}
        >
          <i className="bi bi-eye" />
        </button>
        <button
          type="button"
          className="btn btn-outline-warning"
          aria-label={`Edit conversion for ${row?.itemNumber}`}
          onClick={() => setSelectedEditConversion(row)}
        >
          <i className="bi bi-pencil-square" />
        </button>
        <button
          type="button"
          className="btn btn-outline-danger"
          aria-label={`Delete conversion for ${row?.itemNumber}`}
          disabled={isDeleting}
          onClick={() => deleteConversion(row)}
        >
          <i className="bi bi-trash" />
        </button>
      </div>
    ),
  },
];

export default itemUnitConversionColumns;
