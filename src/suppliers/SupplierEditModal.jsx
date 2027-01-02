import { useState } from "react";
import supplierService from "./supplier.service";
import {
  INCOTERMS,
  ORDER_DAYS,
  SUPPLIER_APPROVAL_STATUSES,
  SUPPLIER_STATUSES,
  SUPPLIER_TYPES,
  formatLabel,
} from "./supplier.constants";

const CURRENCY_REGEX = /^[A-Za-z]{3}$/;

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

const buildInitialForm = (data) => ({
  supplierCode: toStringValue(data?.supplierCode),
  name: toStringValue(data?.name),
  legalName: toStringValue(data?.legalName),
  supplierType: data?.supplierType || "DISTRIBUTOR",
  status: data?.status || "ACTIVE",
  approvalStatus: data?.approvalStatus || "PENDING",
  approvalNotes: toStringValue(data?.approvalNotes),
  taxId: toStringValue(data?.taxId),
  taxRegistrationNumber: toStringValue(data?.taxRegistrationNumber),
  accountNumber: toStringValue(data?.accountNumber),
  website: toStringValue(data?.website),
  portalUrl: toStringValue(data?.portalUrl),
  currencyCode: toStringValue(data?.currencyCode || "USD"),
  paymentTerms: toStringValue(data?.paymentTerms),
  incoterms: toStringValue(data?.incoterms),
  incotermsLocation: toStringValue(data?.incotermsLocation),
  defaultShippingMethod: toStringValue(data?.defaultShippingMethod),
  minimumOrderValue:
    data?.minimumOrderValue != null ? String(data.minimumOrderValue) : "0",
  defaultLeadTimeDays:
    data?.defaultLeadTimeDays != null ? String(data.defaultLeadTimeDays) : "0",
  orderDays:
    Array.isArray(data?.orderDays) && data.orderDays.length > 0
      ? data.orderDays.map(Number)
      : [1, 2, 3, 4, 5],
  receivingTolerancePercent:
    data?.receivingTolerancePercent != null
      ? String(data.receivingTolerancePercent)
      : "0",
  notes: toStringValue(data?.notes),
});

const SupplierEditModalContent = ({ toggle, data, onSaved, title }) => {
  const isEditing = Boolean(data?.id != null);
  const [form, setForm] = useState(() => buildInitialForm(data));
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

  const toggleOrderDay = (dayValue) => {
    setForm((prev) => {
      const exists = prev.orderDays.includes(dayValue);
      const nextDays = exists
        ? prev.orderDays.filter((d) => d !== dayValue)
        : [...prev.orderDays, dayValue].sort((a, b) => a - b);
      return { ...prev, orderDays: nextDays };
    });
  };

  const validate = () => {
    const errors = {};
    if (!form.supplierCode.trim()) {
      errors.supplierCode = "Supplier code is required.";
    }
    if (!form.name.trim()) {
      errors.name = "Supplier name is required.";
    }
    const currency = form.currencyCode.trim();
    if (currency && !CURRENCY_REGEX.test(currency)) {
      errors.currencyCode = "Currency code must be a 3-letter ISO code (e.g. USD).";
    }
    if (form.minimumOrderValue.trim() !== "") {
      const mov = Number(form.minimumOrderValue);
      if (!Number.isFinite(mov) || mov < 0) {
        errors.minimumOrderValue = "Minimum order value must be 0 or greater.";
      }
    }
    if (form.defaultLeadTimeDays.trim() !== "") {
      const ltd = Number(form.defaultLeadTimeDays);
      if (!Number.isInteger(ltd) || ltd < 0) {
        errors.defaultLeadTimeDays =
          "Default lead time must be a whole number of 0 or greater.";
      }
    }
    if (form.receivingTolerancePercent.trim() !== "") {
      const tol = Number(form.receivingTolerancePercent);
      if (!Number.isFinite(tol) || tol < 0 || tol > 100) {
        errors.receivingTolerancePercent =
          "Receiving tolerance must be between 0 and 100.";
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const currency = form.currencyCode.trim();
    const payload = {
      supplierCode: form.supplierCode.trim().toUpperCase(),
      name: form.name.trim(),
      legalName: trimOrNull(form.legalName),
      supplierType: form.supplierType,
      status: form.status,
      approvalStatus: form.approvalStatus,
      approvalNotes: trimOrNull(form.approvalNotes),
      taxId: trimOrNull(form.taxId),
      taxRegistrationNumber: trimOrNull(form.taxRegistrationNumber),
      accountNumber: trimOrNull(form.accountNumber),
      website: trimOrNull(form.website),
      portalUrl: trimOrNull(form.portalUrl),
      currencyCode: currency ? currency.toUpperCase() : "USD",
      paymentTerms: trimOrNull(form.paymentTerms),
      incoterms: form.incoterms || null,
      incotermsLocation: trimOrNull(form.incotermsLocation),
      defaultShippingMethod: trimOrNull(form.defaultShippingMethod),
      minimumOrderValue:
        form.minimumOrderValue.trim() !== ""
          ? Number(form.minimumOrderValue.trim())
          : 0,
      defaultLeadTimeDays:
        form.defaultLeadTimeDays.trim() !== ""
          ? Number(form.defaultLeadTimeDays.trim())
          : 0,
      orderDays: form.orderDays,
      receivingTolerancePercent:
        form.receivingTolerancePercent.trim() !== ""
          ? Number(form.receivingTolerancePercent.trim())
          : 0,
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await supplierService.updateSupplier(data.id, payload)
        : await supplierService.createSupplier(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} supplier.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} supplier:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} supplier.`
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const modalTitle =
    title || (isEditing ? `Edit Supplier: ${data.name}` : "Create Supplier");

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="supplierEditModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="supplierEditModalTitle">
              {modalTitle}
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

              <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                Identification &amp; Status
              </h6>
              <div className="row g-3 mb-4">
                <div className="col-md-3">
                  <label
                    htmlFor="supplierCode"
                    className="form-label fw-semibold"
                  >
                    Supplier Code <span className="text-danger">*</span>
                  </label>
                  <input
                    id="supplierCode"
                    type="text"
                    maxLength={50}
                    className={`form-control text-uppercase ${fieldErrors.supplierCode ? "is-invalid" : ""}`}
                    value={form.supplierCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("supplierCode", e.target.value.toUpperCase())
                    }
                    placeholder="e.g. SUP-001"
                    required
                  />
                  {fieldErrors.supplierCode && (
                    <div className="invalid-feedback">
                      {fieldErrors.supplierCode}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierName"
                    className="form-label fw-semibold"
                  >
                    Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="supplierName"
                    type="text"
                    maxLength={150}
                    className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
                    value={form.name}
                    disabled={isSaving}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="Acme Components"
                    required
                  />
                  {fieldErrors.name && (
                    <div className="invalid-feedback">{fieldErrors.name}</div>
                  )}
                </div>

                <div className="col-md-5">
                  <label
                    htmlFor="supplierLegalName"
                    className="form-label fw-semibold"
                  >
                    Legal Name
                  </label>
                  <input
                    id="supplierLegalName"
                    type="text"
                    maxLength={200}
                    className="form-control"
                    value={form.legalName}
                    disabled={isSaving}
                    onChange={(e) => handleChange("legalName", e.target.value)}
                    placeholder="Acme Components LLC"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierType"
                    className="form-label fw-semibold"
                  >
                    Supplier Type
                  </label>
                  <select
                    id="supplierType"
                    className="form-select"
                    value={form.supplierType}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("supplierType", e.target.value)
                    }
                  >
                    {SUPPLIER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierStatus"
                    className="form-label fw-semibold"
                  >
                    Operational Status
                  </label>
                  <select
                    id="supplierStatus"
                    className="form-select"
                    value={form.status}
                    disabled={isSaving}
                    onChange={(e) => handleChange("status", e.target.value)}
                  >
                    {SUPPLIER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierApprovalStatus"
                    className="form-label fw-semibold"
                  >
                    Approval Status
                  </label>
                  <select
                    id="supplierApprovalStatus"
                    className="form-select"
                    value={form.approvalStatus}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("approvalStatus", e.target.value)
                    }
                  >
                    {SUPPLIER_APPROVAL_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12">
                  <label
                    htmlFor="supplierApprovalNotes"
                    className="form-label fw-semibold"
                  >
                    Approval Notes
                  </label>
                  <input
                    id="supplierApprovalNotes"
                    type="text"
                    className="form-control"
                    value={form.approvalNotes}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("approvalNotes", e.target.value)
                    }
                    placeholder="Optional vendor qualification or approval notes..."
                  />
                </div>
              </div>

              <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                Tax, Account &amp; Online
              </h6>
              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label
                    htmlFor="supplierTaxId"
                    className="form-label fw-semibold"
                  >
                    Tax ID
                  </label>
                  <input
                    id="supplierTaxId"
                    type="text"
                    maxLength={50}
                    className="form-control"
                    value={form.taxId}
                    disabled={isSaving}
                    onChange={(e) => handleChange("taxId", e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierTaxReg"
                    className="form-label fw-semibold"
                  >
                    Tax Registration #
                  </label>
                  <input
                    id="supplierTaxReg"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.taxRegistrationNumber}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("taxRegistrationNumber", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierAccountNumber"
                    className="form-label fw-semibold"
                  >
                    Account Number
                  </label>
                  <input
                    id="supplierAccountNumber"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.accountNumber}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("accountNumber", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="supplierWebsite"
                    className="form-label fw-semibold"
                  >
                    Website
                  </label>
                  <input
                    id="supplierWebsite"
                    type="url"
                    maxLength={255}
                    className="form-control"
                    value={form.website}
                    disabled={isSaving}
                    onChange={(e) => handleChange("website", e.target.value)}
                    placeholder="https://supplier.example.com"
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="supplierPortalUrl"
                    className="form-label fw-semibold"
                  >
                    Vendor Portal URL
                  </label>
                  <input
                    id="supplierPortalUrl"
                    type="url"
                    maxLength={255}
                    className="form-control"
                    value={form.portalUrl}
                    disabled={isSaving}
                    onChange={(e) => handleChange("portalUrl", e.target.value)}
                    placeholder="https://portal.supplier.example.com"
                  />
                </div>
              </div>

              <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                Commercial, MRP Planning &amp; Receiving
              </h6>
              <div className="row g-3">
                <div className="col-md-2">
                  <label
                    htmlFor="supplierCurrency"
                    className="form-label fw-semibold"
                  >
                    Currency
                  </label>
                  <input
                    id="supplierCurrency"
                    type="text"
                    maxLength={3}
                    className={`form-control text-uppercase ${fieldErrors.currencyCode ? "is-invalid" : ""}`}
                    value={form.currencyCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("currencyCode", e.target.value.toUpperCase())
                    }
                    placeholder="USD"
                  />
                  {fieldErrors.currencyCode && (
                    <div className="invalid-feedback">
                      {fieldErrors.currencyCode}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierPaymentTerms"
                    className="form-label fw-semibold"
                  >
                    Payment Terms
                  </label>
                  <input
                    id="supplierPaymentTerms"
                    type="text"
                    maxLength={50}
                    className="form-control"
                    value={form.paymentTerms}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("paymentTerms", e.target.value)
                    }
                    placeholder="NET 30"
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierIncoterms"
                    className="form-label fw-semibold"
                  >
                    Incoterms
                  </label>
                  <select
                    id="supplierIncoterms"
                    className="form-select"
                    value={form.incoterms}
                    disabled={isSaving}
                    onChange={(e) => handleChange("incoterms", e.target.value)}
                  >
                    <option value="">None</option>
                    {INCOTERMS.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="supplierIncotermsLocation"
                    className="form-label fw-semibold"
                  >
                    Incoterms Location
                  </label>
                  <input
                    id="supplierIncotermsLocation"
                    type="text"
                    maxLength={150}
                    className="form-control"
                    value={form.incotermsLocation}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("incotermsLocation", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierShippingMethod"
                    className="form-label fw-semibold"
                  >
                    Default Shipping Method
                  </label>
                  <input
                    id="supplierShippingMethod"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.defaultShippingMethod}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("defaultShippingMethod", e.target.value)
                    }
                    placeholder="UPS Ground"
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierMinOrderValue"
                    className="form-label fw-semibold"
                  >
                    Min Order Value
                  </label>
                  <input
                    id="supplierMinOrderValue"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`form-control ${fieldErrors.minimumOrderValue ? "is-invalid" : ""}`}
                    value={form.minimumOrderValue}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("minimumOrderValue", e.target.value)
                    }
                  />
                  {fieldErrors.minimumOrderValue && (
                    <div className="invalid-feedback">
                      {fieldErrors.minimumOrderValue}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierLeadTime"
                    className="form-label fw-semibold"
                  >
                    Default Lead Time (Days)
                  </label>
                  <input
                    id="supplierLeadTime"
                    type="number"
                    min="0"
                    step="1"
                    className={`form-control ${fieldErrors.defaultLeadTimeDays ? "is-invalid" : ""}`}
                    value={form.defaultLeadTimeDays}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("defaultLeadTimeDays", e.target.value)
                    }
                  />
                  {fieldErrors.defaultLeadTimeDays && (
                    <div className="invalid-feedback">
                      {fieldErrors.defaultLeadTimeDays}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="supplierReceivingTolerance"
                    className="form-label fw-semibold"
                  >
                    Receiving Tolerance (%)
                  </label>
                  <input
                    id="supplierReceivingTolerance"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    className={`form-control ${fieldErrors.receivingTolerancePercent ? "is-invalid" : ""}`}
                    value={form.receivingTolerancePercent}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("receivingTolerancePercent", e.target.value)
                    }
                  />
                  {fieldErrors.receivingTolerancePercent && (
                    <div className="invalid-feedback">
                      {fieldErrors.receivingTolerancePercent}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold d-block">
                    Order Days
                  </label>
                  <div className="d-flex flex-wrap gap-3">
                    {ORDER_DAYS.map((day) => (
                      <div className="form-check" key={day.value}>
                        <input
                          id={`orderDay-${day.value}`}
                          type="checkbox"
                          className="form-check-input"
                          checked={form.orderDays.includes(day.value)}
                          disabled={isSaving}
                          onChange={() => toggleOrderDay(day.value)}
                        />
                        <label
                          htmlFor={`orderDay-${day.value}`}
                          className="form-check-label"
                        >
                          {day.short}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="col-12">
                  <label
                    htmlFor="supplierNotes"
                    className="form-label fw-semibold"
                  >
                    Notes
                  </label>
                  <textarea
                    id="supplierNotes"
                    rows="2"
                    className="form-control"
                    value={form.notes}
                    disabled={isSaving}
                    onChange={(e) => handleChange("notes", e.target.value)}
                    placeholder="Optional supplier notes..."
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
                    ? "Save Changes"
                    : "Create Supplier"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const SupplierEditModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null ? `sup-${data.id}-${data.updatedAt ?? ""}` : "sup-new";
  return <SupplierEditModalContent key={modalKey} data={data} {...props} />;
};

export default SupplierEditModal;
