import { useCallback, useState } from "react";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const AdjustmentDecisionModalContent = ({
  adjustment,
  actionType,
  toggle,
  onConfirm,
}) => {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isReject = actionType === "reject";
  const title = isReject
    ? `Reject Adjustment ${adjustment?.adjustmentNumber ?? ""}`
    : `Cancel Adjustment ${adjustment?.adjustmentNumber ?? ""}`;

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      setError("");
      setIsSubmitting(true);
      try {
        await onConfirm(adjustment, notes.trim() || null);
        toggle();
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            `Failed to ${isReject ? "reject" : "cancel"} inventory adjustment.`
          )
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [adjustment, isReject, notes, onConfirm, toggle]
  );

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjustmentDecisionModalTitle"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="adjustmentDecisionModalTitle">
              {title}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
              disabled={isSubmitting}
            />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}
              <p className="mb-3">
                {isReject
                  ? "Rejecting marks this pending adjustment as REJECTED without modifying inventory."
                  : "Cancelling marks this pending adjustment as CANCELLED without modifying inventory."}
              </p>
              <div>
                <label htmlFor="adjustmentDecisionNotes" className="form-label">
                  {isReject ? "Rejection Notes" : "Cancellation Notes"}{" "}
                  <span className="text-muted">(optional)</span>
                </label>
                <textarea
                  id="adjustmentDecisionNotes"
                  rows="3"
                  maxLength="1000"
                  className="form-control"
                  value={notes}
                  disabled={isSubmitting}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isReject
                      ? "Explain why this adjustment is being rejected..."
                      : "Optional cancellation reason..."
                  }
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
                disabled={isSubmitting}
              >
                Close
              </button>
              <button
                type="submit"
                className={`btn ${isReject ? "btn-warning" : "btn-danger"}`}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Submitting..."
                  : isReject
                    ? "Confirm Reject"
                    : "Confirm Cancel"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const AdjustmentDecisionModal = ({ isOpen, adjustment, actionType, ...props }) => {
  if (!isOpen || !adjustment || !actionType) return null;
  return (
    <AdjustmentDecisionModalContent
      key={`${adjustment.id}-${actionType}`}
      adjustment={adjustment}
      actionType={actionType}
      {...props}
    />
  );
};

export default AdjustmentDecisionModal;
