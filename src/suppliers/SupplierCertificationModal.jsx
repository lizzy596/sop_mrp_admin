import { useState } from "react";
import supplierService from "./supplier.service";
import {
  SUPPLIER_CERTIFICATION_STATUSES,
  formatLabel,
} from "./supplier.constants";

const toStringValue = (value) =>
  value !== null && value !== undefined ? String(value) : "";

const trimOrNull = (value) => {
  const trimmed = String(value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
};

const toDateInput = (value) => {
  if (!value) return "";
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(String(value).trim());
  return isoMatch ? isoMatch[1] : "";
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.data?.error ||
  error?.message ||
  fallback;

const buildInitialForm = (data, defaultSupplierId) => ({
  supplierId: toStringValue(data?.supplierId ?? defaultSupplierId ?? ""),
  certificationType: toStringValue(data?.certificationType),
  certificationNumber: toStringValue(data?.certificationNumber),
  issuingOrganization: toStringValue(data?.issuingOrganization),
  issueDate: toDateInput(data?.issueDate),
  expirationDate: toDateInput(data?.expirationDate),
  status: data?.status || "PENDING_VERIFICATION",
  documentUrl: toStringValue(data?.documentUrl),
  notes: toStringValue(data?.notes),
});

const SupplierCertificationModalContent = ({
  toggle,
  data,
  defaultSupplier,
  suppliers = [],
  onSaved,
}) => {
  const isEditing = Boolean(data?.id != null);
  const lockedSupplierId = defaultSupplier?.id ?? null;
  const [form, setForm] = useState(() =>
    buildInitialForm(data, lockedSupplierId)
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    if (!form.supplierId) {
      errors.supplierId = "Supplier is required.";
    }
    if (!form.certificationType.trim()) {
      errors.certificationType = "Certification type is required.";
    }
    if (
      form.issueDate &&
      form.expirationDate &&
      form.expirationDate < form.issueDate
    ) {
      errors.expirationDate =
        "Expiration date must be on or after issue date.";
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      supplierId: Number(form.supplierId),
      certificationType: form.certificationType.trim(),
      certificationNumber: trimOrNull(form.certificationNumber),
      issuingOrganization: trimOrNull(form.issuingOrganization),
      issueDate: form.issueDate || null,
      expirationDate: form.expirationDate || null,
      status: form.status,
      documentUrl: trimOrNull(form.documentUrl),
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await supplierService.updateSupplierCertification(data.id, payload)
        : await supplierService.createSupplierCertification(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} certification.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} supplier certification:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} certification.`
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const supplierOptions =
    defaultSupplier?.id != null &&
    !suppliers.some((s) => String(s.id) === String(defaultSupplier.id))
      ? [defaultSupplier, ...suppliers]
      : suppliers;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="supplierCertModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="supplierCertModalTitle">
              {isEditing
                ? "Edit Supplier Certification"
                : "Add Supplier Certification"}
              {defaultSupplier?.name ? ` — ${defaultSupplier.name}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
              disabled={isSaving}
            />
          </div>

          <form
            onSubmit={handleSubmit}
            className="d-flex flex-column flex-grow-1 overflow-hidden"
            noValidate
          >
            <div
              className="modal-body"
              style={{ overflowY: "auto", maxHeight: "75vh" }}
            >
              {submitError && (
                <div className="alert alert-danger py-2" role="alert">
                  {submitError}
                </div>
              )}

              <div className="row g-3">
                <div className="col-md-6">
                  <label
                    htmlFor="certSupplierId"
                    className="form-label fw-semibold"
                  >
                    Supplier <span className="text-danger">*</span>
                  </label>
                  <select
                    id="certSupplierId"
                    className={`form-select ${fieldErrors.supplierId ? "is-invalid" : ""}`}
                    value={form.supplierId}
                    disabled={isSaving || lockedSupplierId != null}
                    onChange={(e) => handleChange("supplierId", e.target.value)}
                    required
                  >
                    <option value="">Select supplier...</option>
                    {supplierOptions.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.supplierCode
                          ? `${supplier.supplierCode} — ${supplier.name}`
                          : supplier.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.supplierId && (
                    <div className="invalid-feedback">
                      {fieldErrors.supplierId}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="certStatus"
                    className="form-label fw-semibold"
                  >
                    Status
                  </label>
                  <select
                    id="certStatus"
                    className="form-select"
                    value={form.status}
                    disabled={isSaving}
                    onChange={(e) => handleChange("status", e.target.value)}
                  >
                    {SUPPLIER_CERTIFICATION_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="certType"
                    className="form-label fw-semibold"
                  >
                    Certification Type <span className="text-danger">*</span>
                  </label>
                  <input
                    id="certType"
                    type="text"
                    maxLength={100}
                    className={`form-control ${fieldErrors.certificationType ? "is-invalid" : ""}`}
                    value={form.certificationType}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("certificationType", e.target.value)
                    }
                    placeholder="e.g. ISO 9001, RoHS, AS9100"
                    required
                  />
                  {fieldErrors.certificationType && (
                    <div className="invalid-feedback">
                      {fieldErrors.certificationType}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="certNumber"
                    className="form-label fw-semibold"
                  >
                    Certification Number
                  </label>
                  <input
                    id="certNumber"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.certificationNumber}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("certificationNumber", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="certIssuer"
                    className="form-label fw-semibold"
                  >
                    Issuing Organization
                  </label>
                  <input
                    id="certIssuer"
                    type="text"
                    maxLength={150}
                    className="form-control"
                    value={form.issuingOrganization}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("issuingOrganization", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="certIssueDate"
                    className="form-label fw-semibold"
                  >
                    Issue Date
                  </label>
                  <input
                    id="certIssueDate"
                    type="date"
                    className="form-control"
                    value={form.issueDate}
                    disabled={isSaving}
                    onChange={(e) => handleChange("issueDate", e.target.value)}
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="certExpDate"
                    className="form-label fw-semibold"
                  >
                    Expiration Date
                  </label>
                  <input
                    id="certExpDate"
                    type="date"
                    className={`form-control ${fieldErrors.expirationDate ? "is-invalid" : ""}`}
                    value={form.expirationDate}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("expirationDate", e.target.value)
                    }
                  />
                  {fieldErrors.expirationDate && (
                    <div className="invalid-feedback">
                      {fieldErrors.expirationDate}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label
                    htmlFor="certDocUrl"
                    className="form-label fw-semibold"
                  >
                    Document URL
                  </label>
                  <input
                    id="certDocUrl"
                    type="url"
                    maxLength={500}
                    className="form-control"
                    value={form.documentUrl}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("documentUrl", e.target.value)
                    }
                    placeholder="https://..."
                  />
                </div>

                <div className="col-12">
                  <label
                    htmlFor="certNotes"
                    className="form-label fw-semibold"
                  >
                    Notes
                  </label>
                  <textarea
                    id="certNotes"
                    rows="2"
                    className="form-control"
                    value={form.notes}
                    disabled={isSaving}
                    onChange={(e) => handleChange("notes", e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving}
              >
                {isSaving
                  ? "Saving..."
                  : isEditing
                    ? "Save Certification"
                    : "Add Certification"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const SupplierCertificationModal = ({
  isOpen,
  data,
  defaultSupplier,
  ...props
}) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null
      ? `cert-${data.id}-${data.updatedAt ?? ""}`
      : `cert-new-${defaultSupplier?.id ?? "any"}`;
  return (
    <SupplierCertificationModalContent
      key={modalKey}
      data={data}
      defaultSupplier={defaultSupplier}
      {...props}
    />
  );
};

export default SupplierCertificationModal;
