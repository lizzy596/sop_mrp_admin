import React, { useEffect, useMemo, useState } from "react";
import BomItem from "./BomItem";
import bomService from "./bom.service";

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

const getInitialRevisionId = (data) => {
  const initialRev = data?.activeRevision ?? data?.revisions?.[0] ?? null;
  return initialRev?.id != null ? String(initialRev.id) : "";
};

const BomModal = ({ isOpen, toggle, data, title }) => {
  const [revisions, setRevisions] = useState([]);
  const [selectedRevisionId, setSelectedRevisionId] = useState("");
  const [items, setItems] = useState([]);
  const [isLoadingRevision, setIsLoadingRevision] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !data) {
      return;
    }
    setRevisions(Array.isArray(data?.revisions) ? data.revisions : []);
    setSelectedRevisionId(getInitialRevisionId(data));
    setItems(Array.isArray(data?.items) ? data.items : []);
    setError("");
  }, [data, isOpen]);

  const selectedRevision = useMemo(
    () =>
      revisions.find((rev) => String(rev.id) === String(selectedRevisionId)) ||
      data?.activeRevision ||
      null,
    [revisions, selectedRevisionId, data?.activeRevision]
  );

  const handleRevisionChange = async (event) => {
    const nextRevId = event.target.value;
    setSelectedRevisionId(nextRevId);
    setError("");
    if (!nextRevId) {
      setItems([]);
      return;
    }

    setIsLoadingRevision(true);
    try {
      const res = await bomService.getBomRevisionWithItems(nextRevId);
      if (res?.isError) {
        setError(res?.data?.message || "Failed to load BOM revision.");
        return;
      }
      const payload = res?.data;
      if (Array.isArray(payload?.revisions)) {
        setRevisions(payload.revisions);
      }
      setItems(Array.isArray(payload?.items) ? payload.items : []);
    } catch (err) {
      console.error("Failed to load BOM revision:", err);
      setError(err?.message || "Failed to load BOM revision.");
    } finally {
      setIsLoadingRevision(false);
    }
  };

  const bomNumber =
    data?.bom?.itemNumber || data?.itemNumber || data?.bom?.productNumber || "";
  const assemblyNotes = data?.bom?.assemblyNotes || "";
  const statusBadgeClass =
    STATUS_BADGE_CLASSES[selectedRevision?.status] || "bg-secondary";

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title}
              {bomNumber ? `: ${bomNumber}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={toggle}
            ></button>
          </div>

          <div className="modal-body">
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            <form className="row g-3 mb-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="bomViewItemNumber" className="form-label">
                  Item Number
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="bomViewItemNumber"
                  value={bomNumber}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="bomViewRevisionSelect" className="form-label">
                  Revision
                </label>
                <select
                  id="bomViewRevisionSelect"
                  className="form-select"
                  value={selectedRevisionId}
                  disabled={isLoadingRevision || revisions.length === 0}
                  onChange={handleRevisionChange}
                >
                  {revisions.length === 0 ? (
                    <option value="">No revisions</option>
                  ) : (
                    revisions.map((rev) => (
                      <option key={rev.id} value={String(rev.id)}>
                        Rev {rev.revisionCode} (#{rev.revisionNumber}) -{" "}
                        {rev.status}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="col-12">
                <label htmlFor="bomViewAssemblyNotes" className="form-label">
                  Assembly Notes
                </label>
                <textarea
                  rows="2"
                  className="form-control"
                  id="bomViewAssemblyNotes"
                  value={assemblyNotes}
                  placeholder="No assembly notes provided"
                  disabled
                  readOnly
                />
              </div>
            </form>

            {selectedRevision && (
              <div className="card bg-light mb-3">
                <div className="card-body py-2 px-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                    <div>
                      <strong>
                        Revision {selectedRevision.revisionCode} (#
                        {selectedRevision.revisionNumber})
                      </strong>{" "}
                      <span className={`badge ${statusBadgeClass}`}>
                        {selectedRevision.status}
                      </span>
                    </div>
                    <small className="text-muted">
                      Created: {formatDateTime(selectedRevision.createdAt)}
                      {selectedRevision.activatedAt
                        ? ` | Activated: ${formatDateTime(
                            selectedRevision.activatedAt
                          )}`
                        : ""}
                      {selectedRevision.archivedAt
                        ? ` | Archived: ${formatDateTime(
                            selectedRevision.archivedAt
                          )}`
                        : ""}
                    </small>
                  </div>
                  <div className="small text-muted">
                    <strong>Change Summary:</strong>{" "}
                    {selectedRevision.changeSummary || "No change summary"}
                  </div>
                </div>
              </div>
            )}

            <hr />

            <h6 className="mb-3">Associated Items</h6>
            {isLoadingRevision ? (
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
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => toggle()}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BomModal;
