import { useState } from "react";
import supplierService from "./supplier.service";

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

const buildInitialForm = (data, defaultSupplierId) => ({
  supplierId: toStringValue(data?.supplierId ?? defaultSupplierId ?? ""),
  itemId: toStringValue(data?.itemId ?? ""),
  supplierItemNumber: toStringValue(data?.supplierItemNumber),
  unitPrice: toStringValue(data?.unitPrice),
  currencyCode: toStringValue(data?.currencyCode || "USD"),
  minimumOrderQuantity:
    data?.minimumOrderQuantity != null ? String(data.minimumOrderQuantity) : "1",
  orderMultiple:
    data?.orderMultiple != null ? String(data.orderMultiple) : "1",
  leadTimeDays: toStringValue(data?.leadTimeDays),
  isPreferred: Boolean(data?.isPreferred),
  isActive: data?.isActive !== undefined ? Boolean(data.isActive) : true,
  notes: toStringValue(data?.notes),
});

const SupplierItemEditModalContent = ({
  toggle,
  data,
  defaultSupplier,
  suppliers = [],
  items = [],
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
    if (!form.itemId) {
      errors.itemId = "Item is required.";
    }
    if (form.unitPrice.trim() !== "") {
      const price = Number(form.unitPrice);
      if (!Number.isFinite(price) || price < 0) {
        errors.unitPrice = "Unit price must be 0 or greater.";
      }
    }
    const currency = form.currencyCode.trim();
    if (!currency || !CURRENCY_REGEX.test(currency)) {
      errors.currencyCode = "Currency code must be a 3-letter ISO code (e.g. USD).";
    }
    const moq = Number(form.minimumOrderQuantity);
    if (!Number.isFinite(moq) || moq <= 0) {
      errors.minimumOrderQuantity =
        "Minimum order quantity must be greater than 0.";
    }
    const mult = Number(form.orderMultiple);
    if (!Number.isFinite(mult) || mult <= 0) {
      errors.orderMultiple = "Order multiple must be greater than 0.";
    }
    if (form.leadTimeDays.trim() !== "") {
      const ltd = Number(form.leadTimeDays);
      if (!Number.isInteger(ltd) || ltd < 0) {
        errors.leadTimeDays =
          "Lead time must be a whole number of 0 or greater.";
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

    const payload = {
      supplierId: Number(form.supplierId),
      itemId: Number(form.itemId),
      supplierItemNumber: trimOrNull(form.supplierItemNumber),
      unitPrice:
        form.unitPrice.trim() !== "" ? Number(form.unitPrice.trim()) : null,
      currencyCode: form.currencyCode.trim().toUpperCase(),
      minimumOrderQuantity: Number(form.minimumOrderQuantity),
      orderMultiple: Number(form.orderMultiple),
      leadTimeDays:
        form.leadTimeDays.trim() !== ""
          ? Number(form.leadTimeDays.trim())
          : null,
      isPreferred: Boolean(form.isPreferred),
      isActive: Boolean(form.isActive),
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await supplierService.updateSupplierItem(data.id, payload)
        : await supplierService.createSupplierItem(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} supplier item.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} supplier item:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} supplier item.`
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
      aria-labelledby="supplierItemEditModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="supplierItemEditModalTitle">
              {isEditing ? "Edit Supplier Item" : "Create Supplier Item"}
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
                    htmlFor="siSupplierId"
                    className="form-label fw-semibold"
                  >
                    Supplier <span className="text-danger">*</span>
                  </label>
                  <select
                    id="siSupplierId"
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
                  <label htmlFor="siItemId" className="form-label fw-semibold">
                    Item <span className="text-danger">*</span>
                  </label>
                  <select
                    id="siItemId"
                    className={`form-select ${fieldErrors.itemId ? "is-invalid" : ""}`}
                    value={form.itemId}
                    disabled={isSaving}
                    onChange={(e) => handleChange("itemId", e.target.value)}
                    required
                  >
                    <option value="">Select item...</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.itemNumber}
                        {item.name ? ` — ${item.name}` : ""}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.itemId && (
                    <div className="invalid-feedback">{fieldErrors.itemId}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="siSupplierItemNumber"
                    className="form-label fw-semibold"
                  >
                    Supplier Item #
                  </label>
                  <input
                    id="siSupplierItemNumber"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.supplierItemNumber}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("supplierItemNumber", e.target.value)
                    }
                    placeholder="Vendor SKU / Part #"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="siUnitPrice"
                    className="form-label fw-semibold"
                  >
                    Unit Price
                  </label>
                  <input
                    id="siUnitPrice"
                    type="number"
                    step="any"
                    min="0"
                    className={`form-control ${fieldErrors.unitPrice ? "is-invalid" : ""}`}
                    value={form.unitPrice}
                    disabled={isSaving}
                    onChange={(e) => handleChange("unitPrice", e.target.value)}
                    placeholder="0.00"
                  />
                  {fieldErrors.unitPrice && (
                    <div className="invalid-feedback">
                      {fieldErrors.unitPrice}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="siCurrencyCode"
                    className="form-label fw-semibold"
                  >
                    Currency <span className="text-danger">*</span>
                  </label>
                  <input
                    id="siCurrencyCode"
                    type="text"
                    maxLength={3}
                    className={`form-control text-uppercase ${fieldErrors.currencyCode ? "is-invalid" : ""}`}
                    value={form.currencyCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("currencyCode", e.target.value.toUpperCase())
                    }
                    placeholder="USD"
                    required
                  />
                  {fieldErrors.currencyCode && (
                    <div className="invalid-feedback">
                      {fieldErrors.currencyCode}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label htmlFor="siMoq" className="form-label fw-semibold">
                    Min Order Qty <span className="text-danger">*</span>
                  </label>
                  <input
                    id="siMoq"
                    type="number"
                    step="any"
                    min="0.000001"
                    className={`form-control ${fieldErrors.minimumOrderQuantity ? "is-invalid" : ""}`}
                    value={form.minimumOrderQuantity}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("minimumOrderQuantity", e.target.value)
                    }
                    required
                  />
                  {fieldErrors.minimumOrderQuantity && (
                    <div className="invalid-feedback">
                      {fieldErrors.minimumOrderQuantity}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="siOrderMultiple"
                    className="form-label fw-semibold"
                  >
                    Order Multiple <span className="text-danger">*</span>
                  </label>
                  <input
                    id="siOrderMultiple"
                    type="number"
                    step="any"
                    min="0.000001"
                    className={`form-control ${fieldErrors.orderMultiple ? "is-invalid" : ""}`}
                    value={form.orderMultiple}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("orderMultiple", e.target.value)
                    }
                    required
                  />
                  {fieldErrors.orderMultiple && (
                    <div className="invalid-feedback">
                      {fieldErrors.orderMultiple}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="siLeadTimeDays"
                    className="form-label fw-semibold"
                  >
                    Lead Time Override (Days)
                  </label>
                  <input
                    id="siLeadTimeDays"
                    type="number"
                    step="1"
                    min="0"
                    className={`form-control ${fieldErrors.leadTimeDays ? "is-invalid" : ""}`}
                    value={form.leadTimeDays}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("leadTimeDays", e.target.value)
                    }
                    placeholder="Blank = supplier default"
                  />
                  {fieldErrors.leadTimeDays && (
                    <div className="invalid-feedback">
                      {fieldErrors.leadTimeDays}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="siIsPreferred"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isPreferred}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isPreferred", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="siIsPreferred"
                      className="form-check-label fw-semibold"
                    >
                      Preferred supplier for this item
                    </label>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      id="siIsActive"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isActive}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isActive", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="siIsActive"
                      className="form-check-label fw-semibold"
                    >
                      Active
                    </label>
                  </div>
                </div>

                <div className="col-12">
                  <label htmlFor="siNotes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    id="siNotes"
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
                    ? "Save Changes"
                    : "Create Supplier Item"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const SupplierItemEditModal = ({
  isOpen,
  data,
  defaultSupplier,
  ...props
}) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null
      ? `si-${data.id}-${data.updatedAt ?? ""}`
      : `si-new-${defaultSupplier?.id ?? "any"}`;
  return (
    <SupplierItemEditModalContent
      key={modalKey}
      data={data}
      defaultSupplier={defaultSupplier}
      {...props}
    />
  );
};

export default SupplierItemEditModal;
