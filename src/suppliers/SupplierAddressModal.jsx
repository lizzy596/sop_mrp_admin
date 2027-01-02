import { useState } from "react";
import supplierService from "./supplier.service";
import { SUPPLIER_ADDRESS_TYPES, formatLabel } from "./supplier.constants";

const COUNTRY_CODE_REGEX = /^[A-Za-z]{2}$/;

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
  addressType: data?.addressType || "HEADQUARTERS",
  label: toStringValue(data?.label),
  addressLine1: toStringValue(data?.addressLine1),
  addressLine2: toStringValue(data?.addressLine2),
  city: toStringValue(data?.city),
  stateRegion: toStringValue(data?.stateRegion),
  postalCode: toStringValue(data?.postalCode),
  countryCode: toStringValue(data?.countryCode || "US"),
  isDefault: Boolean(data?.isDefault),
  isActive: data?.isActive !== undefined ? Boolean(data.isActive) : true,
  notes: toStringValue(data?.notes),
});

const SupplierAddressModalContent = ({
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
    if (!form.addressType) {
      errors.addressType = "Address type is required.";
    }
    if (!form.addressLine1.trim()) {
      errors.addressLine1 = "Address line 1 is required.";
    }
    if (!form.city.trim()) {
      errors.city = "City is required.";
    }
    const country = form.countryCode.trim();
    if (!country || !COUNTRY_CODE_REGEX.test(country)) {
      errors.countryCode =
        "Country code must be a valid 2-letter ISO code (e.g. US).";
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
      addressType: form.addressType,
      label: trimOrNull(form.label),
      addressLine1: form.addressLine1.trim(),
      addressLine2: trimOrNull(form.addressLine2),
      city: form.city.trim(),
      stateRegion: trimOrNull(form.stateRegion),
      postalCode: trimOrNull(form.postalCode),
      countryCode: form.countryCode.trim().toUpperCase(),
      isDefault: Boolean(form.isDefault),
      isActive: Boolean(form.isActive),
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await supplierService.updateSupplierAddress(data.id, payload)
        : await supplierService.createSupplierAddress(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} supplier address.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} supplier address:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} supplier address.`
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
      aria-labelledby="supplierAddressModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="supplierAddressModalTitle">
              {isEditing ? "Edit Supplier Address" : "Add Supplier Address"}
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
                    htmlFor="addrSupplierId"
                    className="form-label fw-semibold"
                  >
                    Supplier <span className="text-danger">*</span>
                  </label>
                  <select
                    id="addrSupplierId"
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
                    htmlFor="addrType"
                    className="form-label fw-semibold"
                  >
                    Address Type <span className="text-danger">*</span>
                  </label>
                  <select
                    id="addrType"
                    className={`form-select ${fieldErrors.addressType ? "is-invalid" : ""}`}
                    value={form.addressType}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("addressType", e.target.value)
                    }
                    required
                  >
                    {SUPPLIER_ADDRESS_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.addressType && (
                    <div className="invalid-feedback">
                      {fieldErrors.addressType}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="addrLabel"
                    className="form-label fw-semibold"
                  >
                    Label
                  </label>
                  <input
                    id="addrLabel"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.label}
                    disabled={isSaving}
                    onChange={(e) => handleChange("label", e.target.value)}
                    placeholder="e.g. West Coast Hub"
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="addrLine1"
                    className="form-label fw-semibold"
                  >
                    Address Line 1 <span className="text-danger">*</span>
                  </label>
                  <input
                    id="addrLine1"
                    type="text"
                    maxLength={200}
                    className={`form-control ${fieldErrors.addressLine1 ? "is-invalid" : ""}`}
                    value={form.addressLine1}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("addressLine1", e.target.value)
                    }
                    required
                  />
                  {fieldErrors.addressLine1 && (
                    <div className="invalid-feedback">
                      {fieldErrors.addressLine1}
                    </div>
                  )}
                </div>

                <div className="col-md-12">
                  <label
                    htmlFor="addrLine2"
                    className="form-label fw-semibold"
                  >
                    Address Line 2
                  </label>
                  <input
                    id="addrLine2"
                    type="text"
                    maxLength={200}
                    className="form-control"
                    value={form.addressLine2}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("addressLine2", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="addrCity" className="form-label fw-semibold">
                    City <span className="text-danger">*</span>
                  </label>
                  <input
                    id="addrCity"
                    type="text"
                    maxLength={100}
                    className={`form-control ${fieldErrors.city ? "is-invalid" : ""}`}
                    value={form.city}
                    disabled={isSaving}
                    onChange={(e) => handleChange("city", e.target.value)}
                    required
                  />
                  {fieldErrors.city && (
                    <div className="invalid-feedback">{fieldErrors.city}</div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="addrStateRegion"
                    className="form-label fw-semibold"
                  >
                    State / Region
                  </label>
                  <input
                    id="addrStateRegion"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.stateRegion}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("stateRegion", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="addrPostalCode"
                    className="form-label fw-semibold"
                  >
                    Postal Code
                  </label>
                  <input
                    id="addrPostalCode"
                    type="text"
                    maxLength={30}
                    className="form-control"
                    value={form.postalCode}
                    disabled={isSaving}
                    onChange={(e) => handleChange("postalCode", e.target.value)}
                  />
                </div>

                <div className="col-md-2">
                  <label
                    htmlFor="addrCountryCode"
                    className="form-label fw-semibold"
                  >
                    Country <span className="text-danger">*</span>
                  </label>
                  <input
                    id="addrCountryCode"
                    type="text"
                    maxLength={2}
                    className={`form-control text-uppercase ${fieldErrors.countryCode ? "is-invalid" : ""}`}
                    value={form.countryCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("countryCode", e.target.value.toUpperCase())
                    }
                    placeholder="US"
                    required
                  />
                  {fieldErrors.countryCode && (
                    <div className="invalid-feedback">
                      {fieldErrors.countryCode}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="addrIsDefault"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isDefault}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isDefault", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="addrIsDefault"
                      className="form-check-label fw-semibold"
                    >
                      Default for this address type
                    </label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="addrIsActive"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isActive}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isActive", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="addrIsActive"
                      className="form-check-label fw-semibold"
                    >
                      Active
                    </label>
                  </div>
                </div>

                <div className="col-12">
                  <label htmlFor="addrNotes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    id="addrNotes"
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
                    ? "Save Address"
                    : "Add Address"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const SupplierAddressModal = ({ isOpen, data, defaultSupplier, ...props }) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null
      ? `addr-${data.id}-${data.updatedAt ?? ""}`
      : `addr-new-${defaultSupplier?.id ?? "any"}`;
  return (
    <SupplierAddressModalContent
      key={modalKey}
      data={data}
      defaultSupplier={defaultSupplier}
      {...props}
    />
  );
};

export default SupplierAddressModal;
