import { useEffect, useMemo, useState } from "react";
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

const mergeRevisionEmails = (baseRevisions, enrichedRevisions) => {
  if (!Array.isArray(baseRevisions)) return [];
  const enrichedById = new Map(
    (Array.isArray(enrichedRevisions) ? enrichedRevisions : []).map((rev) => [
      String(rev.id),
      rev,
    ])
  );
  return baseRevisions.map((rev) => {
    const match = enrichedById.get(String(rev.id));
    if (!match) return rev;
    return {
      ...rev,
      createdByEmail: rev.createdByEmail ?? match.createdByEmail ?? null,
      activatedByEmail: rev.activatedByEmail ?? match.activatedByEmail ?? null,
    };
  });
};

const BomModalContent = ({ toggle, data, title }) => {
  const [revisions, setRevisions] = useState(() =>
    Array.isArray(data?.revisions) ? data.revisions : []
  );
  const [selectedRevisionId, setSelectedRevisionId] = useState(() =>
    getInitialRevisionId(data)
  );
  const [items, setItems] = useState(() =>
    Array.isArray(data?.items) ? data.items : []
  );
  const [isLoadingRevision, setIsLoadingRevision] = useState(false);
  const [error, setError] = useState("");

  const bomId = data?.bom?.id ?? data?.id ?? null;

  // Fetch revisions list to ensure createdByEmail & activatedByEmail are populated
  useEffect(() => {
    if (!bomId) return undefined;
    let active = true;

    const loadRevisionEmails = async () => {
      try {
        const res = await bomService.getBomRevisions(bomId);
        if (!active || res?.isError || !Array.isArray(res?.data)) return;
        setRevisions((prev) =>
          prev.length > 0 ? mergeRevisionEmails(prev, res.data) : res.data
        );
      } catch {
        // Ignore enrichment errors; fallback to existing revision metadata
      }
    };

    loadRevisionEmails();
    return () => {
      active = false;
    };
  }, [bomId]);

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
        setRevisions((prev) => mergeRevisionEmails(payload.revisions, prev));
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

  const createdByDisplay =
    selectedRevision?.createdByEmail ||
    (selectedRevision?.createdBy != null
      ? `User #${selectedRevision.createdBy}`
      : "-");
  const activatedByDisplay =
    selectedRevision?.activatedByEmail ||
    (selectedRevision?.activatedBy != null
      ? `User #${selectedRevision.activatedBy}`
      : "-");

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block" }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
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

              <div className="col-md-6">
                <label htmlFor="bomViewCreatedByEmail" className="form-label">
                  Created By
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="bomViewCreatedByEmail"
                  value={createdByDisplay}
                  disabled
                  readOnly
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="bomViewActivatedByEmail" className="form-label">
                  Activated By
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="bomViewActivatedByEmail"
                  value={activatedByDisplay}
                  disabled
                  readOnly
                />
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

const BomModal = ({ isOpen, data, ...props }) => {
  if (!isOpen || !data) return null;
  const bomId = data?.bom?.id ?? data?.id ?? "bom";
  return <BomModalContent key={bomId} data={data} {...props} />;
};

export default BomModal;
