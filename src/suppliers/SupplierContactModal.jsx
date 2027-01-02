import { useState } from "react";
import supplierService from "./supplier.service";
import { SUPPLIER_CONTACT_TYPES, formatLabel } from "./supplier.constants";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const toStringValue = (value) =>
  value !== null && value !== undefined ? String(value) : "";

const trimOrNull = (value) => {
  const trimmed = String(value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.data?.error ||
  error?.message ||
  fallback;

const buildInitialForm = (data, defaultSupplierId) => ({
  supplierId: toStringValue(data?.supplierId ?? defaultSupplierId ?? ""),
  name: toStringValue(data?.name),
  jobTitle: toStringValue(data?.jobTitle),
  contactType: data?.contactType || "GENERAL",
  email: toStringValue(data?.email),
  phone: toStringValue(data?.phone),
  isPrimary: Boolean(data?.isPrimary),
  isActive: data?.isActive !== undefined ? Boolean(data.isActive) : true,
  notes: toStringValue(data?.notes),
});

const SupplierContactModalContent = ({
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
    if (!form.name.trim()) {
      errors.name = "Contact name is required.";
    }
    const emailVal = form.email.trim();
    if (emailVal && !EMAIL_REGEX.test(emailVal)) {
      errors.email = "Enter a valid email address.";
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
      name: form.name.trim(),
      jobTitle: trimOrNull(form.jobTitle),
      contactType: form.contactType,
      email: trimOrNull(form.email)?.toLowerCase() ?? null,
      phone: trimOrNull(form.phone),
      isPrimary: Boolean(form.isPrimary),
      isActive: Boolean(form.isActive),
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await supplierService.updateSupplierContact(data.id, payload)
        : await supplierService.createSupplierContact(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} supplier contact.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} supplier contact:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} supplier contact.`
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
      aria-labelledby="supplierContactModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="supplierContactModalTitle">
              {isEditing ? "Edit Supplier Contact" : "Add Supplier Contact"}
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
                    htmlFor="contactSupplierId"
                    className="form-label fw-semibold"
                  >
                    Supplier <span className="text-danger">*</span>
                  </label>
                  <select
                    id="contactSupplierId"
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
                    htmlFor="contactType"
                    className="form-label fw-semibold"
                  >
                    Contact Type
                  </label>
                  <select
                    id="contactType"
                    className="form-select"
                    value={form.contactType}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("contactType", e.target.value)
                    }
                  >
                    {SUPPLIER_CONTACT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="contactName"
                    className="form-label fw-semibold"
                  >
                    Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="contactName"
                    type="text"
                    maxLength={150}
                    className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
                    value={form.name}
                    disabled={isSaving}
                    onChange={(e) => handleChange("name", e.target.value)}
                    required
                  />
                  {fieldErrors.name && (
                    <div className="invalid-feedback">{fieldErrors.name}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="contactJobTitle"
                    className="form-label fw-semibold"
                  >
                    Job Title
                  </label>
                  <input
                    id="contactJobTitle"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.jobTitle}
                    disabled={isSaving}
                    onChange={(e) => handleChange("jobTitle", e.target.value)}
                    placeholder="Account Manager"
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="contactEmail"
                    className="form-label fw-semibold"
                  >
                    Email
                  </label>
                  <input
                    id="contactEmail"
                    type="email"
                    maxLength={255}
                    className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
                    value={form.email}
                    disabled={isSaving}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="contact@supplier.example.com"
                  />
                  {fieldErrors.email && (
                    <div className="invalid-feedback">{fieldErrors.email}</div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="contactPhone"
                    className="form-label fw-semibold"
                  >
                    Phone
                  </label>
                  <input
                    id="contactPhone"
                    type="text"
                    maxLength={50}
                    className="form-control"
                    value={form.phone}
                    disabled={isSaving}
                    onChange={(e) => handleChange("phone", e.target.value)}
                  />
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="contactIsPrimary"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isPrimary}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isPrimary", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="contactIsPrimary"
                      className="form-check-label fw-semibold"
                    >
                      Primary contact for this type
                    </label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="contactIsActive"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isActive}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isActive", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="contactIsActive"
                      className="form-check-label fw-semibold"
                    >
                      Active
                    </label>
                  </div>
                </div>

                <div className="col-12">
                  <label
                    htmlFor="contactNotes"
                    className="form-label fw-semibold"
                  >
                    Notes
                  </label>
                  <textarea
                    id="contactNotes"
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
                    ? "Save Contact"
                    : "Add Contact"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const SupplierContactModal = ({ isOpen, data, defaultSupplier, ...props }) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null
      ? `contact-${data.id}-${data.updatedAt ?? ""}`
      : `contact-new-${defaultSupplier?.id ?? "any"}`;
  return (
    <SupplierContactModalContent
      key={modalKey}
      data={data}
      defaultSupplier={defaultSupplier}
      {...props}
    />
  );
};

export default SupplierContactModal;
