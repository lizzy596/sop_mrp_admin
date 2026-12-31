import BomItem from "./BomItem";

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success",
  DRAFT: "bg-warning text-dark",
  ARCHIVED: "bg-secondary",
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const BomRevisionModal = ({
  isOpen,
  toggle,
  revision,
  items = [],
  itemNumber = "",
  assemblyNotes = "",
  isLoadingItems = false,
  error = "",
}) => {
  if (!isOpen || !revision) return null;

  const statusBadgeClass =
    STATUS_BADGE_CLASSES[String(revision?.status ?? "").toUpperCase()] ||
    "bg-secondary";

  const createdByDisplay =
    revision?.createdByEmail ||
    (revision?.createdBy != null ? `User #${revision.createdBy}` : "-");
  const activatedByDisplay =
    revision?.activatedByEmail ||
    (revision?.activatedBy != null ? `User #${revision.activatedBy}` : "-");

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bomRevisionModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="bomRevisionModalTitle">
              BOM Revision {revision.revisionCode} (#{revision.revisionNumber})
              {revision.status && (
                <span className={`badge ms-2 ${statusBadgeClass}`}>
                  {revision.status}
                </span>
              )}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>

          <div className="modal-body">
            {error && (
              <div className="alert alert-danger py-2" role="alert">
                {error}
              </div>
            )}

            <form className="row g-3 mb-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-4">
                <label htmlFor="revViewItemNumber" className="form-label">
                  Item Number
                </label>
                <input
                  id="revViewItemNumber"
                  type="text"
                  className="form-control"
                  value={itemNumber || "-"}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="revViewNumber" className="form-label">
                  Revision Number
                </label>
                <input
                  id="revViewNumber"
                  type="text"
                  className="form-control"
                  value={
                    revision.revisionNumber != null
                      ? `#${revision.revisionNumber}`
                      : "-"
                  }
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="revViewCode" className="form-label">
                  Revision Code
                </label>
                <input
                  id="revViewCode"
                  type="text"
                  className="form-control"
                  value={revision.revisionCode || "-"}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="revViewCreatedBy" className="form-label">
                  Created By
                </label>
                <input
                  id="revViewCreatedBy"
                  type="text"
                  className="form-control"
                  value={createdByDisplay}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="revViewActivatedBy" className="form-label">
                  Activated By
                </label>
                <input
                  id="revViewActivatedBy"
                  type="text"
                  className="form-control"
                  value={activatedByDisplay}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="revViewCreatedAt" className="form-label">
                  Created At
                </label>
                <input
                  id="revViewCreatedAt"
                  type="text"
                  className="form-control"
                  value={formatDateTime(revision.createdAt)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="revViewActivatedAt" className="form-label">
                  Activated At
                </label>
                <input
                  id="revViewActivatedAt"
                  type="text"
                  className="form-control"
                  value={formatDateTime(revision.activatedAt)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-md-4">
                <label htmlFor="revViewArchivedAt" className="form-label">
                  Archived At
                </label>
                <input
                  id="revViewArchivedAt"
                  type="text"
                  className="form-control"
                  value={formatDateTime(revision.archivedAt)}
                  readOnly
                  disabled
                />
              </div>

              <div className="col-12">
                <label htmlFor="revViewChangeSummary" className="form-label">
                  Change Summary
                </label>
                <textarea
                  id="revViewChangeSummary"
                  rows="2"
                  className="form-control"
                  value={revision.changeSummary || "No change summary provided"}
                  readOnly
                  disabled
                />
              </div>

              {assemblyNotes && (
                <div className="col-12">
                  <label htmlFor="revViewAssemblyNotes" className="form-label">
                    Assembly Notes
                  </label>
                  <textarea
                    id="revViewAssemblyNotes"
                    rows="2"
                    className="form-control"
                    value={assemblyNotes}
                    readOnly
                    disabled
                  />
                </div>
              )}
            </form>

            <hr />

            <h6 className="mb-3">Associated Items</h6>
            {isLoadingItems ? (
              <p className="text-muted">Loading revision items...</p>
            ) : items.length > 0 ? (
              items.map((item) => (
                <BomItem key={item.id} data={item} isEditable={false} />
              ))
            ) : (
              <p className="text-muted">No items found for this revision.</p>
            )}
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

export default BomRevisionModal;
