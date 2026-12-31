const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const formatDelta = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const num = Number(value);
  return Number.isFinite(num) ? `${num > 0 ? "+" : ""}${num}` : String(value);
};

const InventoryTransactionModal = ({
  isOpen,
  toggle,
  data,
  itemLookup = {},
  userLookup = {},
}) => {
  const itemLabel =
    data?.itemId != null
      ? itemLookup[data.itemId]
        ? `${itemLookup[data.itemId]} (#${data.itemId})`
        : `Item #${data.itemId}`
      : "";

  const userLabel =
    data?.createdByUserId != null
      ? userLookup[data.createdByUserId] || `User #${data.createdByUserId}`
      : "";

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
      role="dialog"
      aria-modal={isOpen}
      aria-labelledby="inventoryTransactionModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="inventoryTransactionModalTitle">
              Inventory Transaction {data?.id ? `#${data.id}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>
          <div className="modal-body">
            <form className="row g-3">
              <div className="col-md-4">
                <label htmlFor="txnViewType" className="form-label">
                  Transaction Type
                </label>
                <input
                  id="txnViewType"
                  className="form-control"
                  value={data?.transactionTypeCode ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="txnViewItem" className="form-label">
                  Item
                </label>
                <input
                  id="txnViewItem"
                  className="form-control"
                  value={itemLabel}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="txnViewIntakeId" className="form-label">
                  Item Intake ID
                </label>
                <input
                  id="txnViewIntakeId"
                  className="form-control"
                  value={data?.itemIntakeId ?? ""}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-3">
                <label htmlFor="txnViewQtyDelta" className="form-label">
                  Quantity Delta
                </label>
                <input
                  id="txnViewQtyDelta"
                  className="form-control"
                  value={formatDelta(data?.quantityDelta)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label htmlFor="txnViewUom" className="form-label">
                  Unit of Measure
                </label>
                <input
                  id="txnViewUom"
                  className="form-control"
                  value={data?.unitOfMeasure ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label htmlFor="txnViewAllocDelta" className="form-label">
                  Allocation Qty Delta
                </label>
                <input
                  id="txnViewAllocDelta"
                  className="form-control"
                  value={formatDelta(data?.allocationQuantityDelta)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label htmlFor="txnViewAllocUom" className="form-label">
                  Allocation UOM
                </label>
                <input
                  id="txnViewAllocUom"
                  className="form-control"
                  value={data?.allocationUnitOfMeasure ?? ""}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="txnViewSourceType" className="form-label">
                  Source Document Type
                </label>
                <input
                  id="txnViewSourceType"
                  className="form-control"
                  value={data?.sourceDocumentType ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label htmlFor="txnViewSourceDocId" className="form-label">
                  Source Doc ID
                </label>
                <input
                  id="txnViewSourceDocId"
                  className="form-control"
                  value={data?.sourceDocumentId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-2">
                <label htmlFor="txnViewSourceLineId" className="form-label">
                  Line ID
                </label>
                <input
                  id="txnViewSourceLineId"
                  className="form-control"
                  value={data?.sourceLineId ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-3">
                <label htmlFor="txnViewSourceEvent" className="form-label">
                  Source Event
                </label>
                <input
                  id="txnViewSourceEvent"
                  className="form-control"
                  value={data?.sourceEvent ?? ""}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="txnViewLot" className="form-label">
                  Lot Number
                </label>
                <input
                  id="txnViewLot"
                  className="form-control"
                  value={data?.lotNumber ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="txnViewSerial" className="form-label">
                  Serial Number
                </label>
                <input
                  id="txnViewSerial"
                  className="form-control"
                  value={data?.serialNumber ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="txnViewCreatedBy" className="form-label">
                  Created By
                </label>
                <input
                  id="txnViewCreatedBy"
                  className="form-control"
                  value={userLabel}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="txnViewOccurredAt" className="form-label">
                  Occurred At
                </label>
                <input
                  id="txnViewOccurredAt"
                  className="form-control"
                  value={formatDateTime(data?.occurredAt)}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="txnViewCreatedAt" className="form-label">
                  Created At
                </label>
                <input
                  id="txnViewCreatedAt"
                  className="form-control"
                  value={formatDateTime(data?.createdAt)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-12">
                <label htmlFor="txnViewNotes" className="form-label">
                  Notes
                </label>
                <textarea
                  id="txnViewNotes"
                  rows="2"
                  className="form-control"
                  value={data?.notes || "No notes provided"}
                  readOnly
                  disabled
                />
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-primary" onClick={toggle}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryTransactionModal;
