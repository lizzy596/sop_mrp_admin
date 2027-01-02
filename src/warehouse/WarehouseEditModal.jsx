import { useState } from "react";
import warehouseService from "./warehouse.service";
import { WAREHOUSE_STATUSES, WAREHOUSE_TYPES } from "./warehouse.constants";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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

const buildInitialForm = (data) => ({
  name: toStringValue(data?.name),
  status: data?.status || "ACTIVE",
  isDefault: Boolean(data?.isDefault),
  warehouseType: data?.warehouseType || "MAIN",
  addressLine1: toStringValue(data?.addressLine1),
  addressLine2: toStringValue(data?.addressLine2),
  city: toStringValue(data?.city),
  stateProvince: toStringValue(data?.stateProvince),
  postalCode: toStringValue(data?.postalCode),
  countryCode: toStringValue(data?.countryCode),
  latitude: toStringValue(data?.latitude),
  longitude: toStringValue(data?.longitude),
  managerUserId: toStringValue(data?.managerUserId),
  contactName: toStringValue(data?.contactName),
  phone: toStringValue(data?.phone),
  email: toStringValue(data?.email),
  dockInstructions: toStringValue(data?.dockInstructions),
  taxJurisdictionCode: toStringValue(data?.taxJurisdictionCode),
  defaultTaxRate: toStringValue(data?.defaultTaxRate),
  isReceivingEnabled:
    data?.isReceivingEnabled !== undefined
      ? Boolean(data.isReceivingEnabled)
      : true,
  isShippingEnabled:
    data?.isShippingEnabled !== undefined
      ? Boolean(data.isShippingEnabled)
      : true,
});

const WarehouseEditModalContent = ({
  toggle,
  data,
  users = [],
  onSaved,
  title,
}) => {
  const isEditing = Boolean(data?.id != null);
  const [form, setForm] = useState(() => buildInitialForm(data));
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "status" && value !== "ACTIVE" && prev.isDefault) {
        next.isDefault = false;
      }
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      errors.name = "Warehouse name is required.";
    }

    if (form.isDefault && form.status !== "ACTIVE") {
      errors.isDefault = "Default warehouse must have ACTIVE status.";
    }

    const country = form.countryCode.trim();
    if (country && !COUNTRY_CODE_REGEX.test(country)) {
      errors.countryCode =
        "Country code must be a valid 2-letter ISO code (e.g. US).";
    }

    const latRaw = form.latitude.trim();
    if (latRaw !== "") {
      const lat = Number(latRaw);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        errors.latitude = "Latitude must be between -90 and 90.";
      }
    }

    const lonRaw = form.longitude.trim();
    if (lonRaw !== "") {
      const lon = Number(lonRaw);
      if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
        errors.longitude = "Longitude must be between -180 and 180.";
      }
    }

    const emailVal = form.email.trim();
    if (emailVal && !EMAIL_REGEX.test(emailVal)) {
      errors.email = "Enter a valid email address.";
    }

    const taxRaw = form.defaultTaxRate.trim();
    if (taxRaw !== "") {
      const tax = Number(taxRaw);
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        errors.defaultTaxRate = "Default tax rate must be between 0 and 100.";
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const countryTrimmed = form.countryCode.trim();
    const payload = {
      name: form.name.trim(),
      status: form.status,
      isDefault: Boolean(form.isDefault),
      warehouseType: form.warehouseType,
      addressLine1: trimOrNull(form.addressLine1),
      addressLine2: trimOrNull(form.addressLine2),
      city: trimOrNull(form.city),
      stateProvince: trimOrNull(form.stateProvince),
      postalCode: trimOrNull(form.postalCode),
      countryCode: countryTrimmed ? countryTrimmed.toUpperCase() : null,
      latitude: form.latitude.trim() !== "" ? Number(form.latitude.trim()) : null,
      longitude:
        form.longitude.trim() !== "" ? Number(form.longitude.trim()) : null,
      managerUserId:
        form.managerUserId !== "" ? Number(form.managerUserId) : null,
      contactName: trimOrNull(form.contactName),
      phone: trimOrNull(form.phone),
      email: trimOrNull(form.email)?.toLowerCase() ?? null,
      dockInstructions: trimOrNull(form.dockInstructions),
      taxJurisdictionCode: trimOrNull(form.taxJurisdictionCode),
      defaultTaxRate:
        form.defaultTaxRate.trim() !== ""
          ? Number(form.defaultTaxRate.trim())
          : null,
      isReceivingEnabled: Boolean(form.isReceivingEnabled),
      isShippingEnabled: Boolean(form.isShippingEnabled),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await warehouseService.updateWarehouse(data.id, payload)
        : await warehouseService.createWarehouse(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} warehouse.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} warehouse:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} warehouse.`
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const modalTitle =
    title || (isEditing ? `Edit Warehouse: ${data.name}` : "Create Warehouse");

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="warehouseEditModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="warehouseEditModalTitle">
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
                General &amp; Operations
              </h6>
              <div className="row g-3 mb-4">
                <div className="col-md-5">
                  <label
                    htmlFor="warehouseName"
                    className="form-label fw-semibold"
                  >
                    Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="warehouseName"
                    type="text"
                    className={`form-control ${fieldErrors.name ? "is-invalid" : ""}`}
                    value={form.name}
                    disabled={isSaving}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="e.g. Main Distribution Center"
                    required
                  />
                  {fieldErrors.name && (
                    <div className="invalid-feedback">{fieldErrors.name}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehouseType"
                    className="form-label fw-semibold"
                  >
                    Warehouse Type
                  </label>
                  <select
                    id="warehouseType"
                    className="form-select"
                    value={form.warehouseType}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("warehouseType", e.target.value)
                    }
                  >
                    {WAREHOUSE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="warehouseStatus"
                    className="form-label fw-semibold"
                  >
                    Status
                  </label>
                  <select
                    id="warehouseStatus"
                    className="form-select"
                    value={form.status}
                    disabled={isSaving}
                    onChange={(e) => handleChange("status", e.target.value)}
                  >
                    {WAREHOUSE_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <div className="form-check">
                    <input
                      id="warehouseIsDefault"
                      type="checkbox"
                      className={`form-check-input ${fieldErrors.isDefault ? "is-invalid" : ""}`}
                      checked={form.isDefault}
                      disabled={isSaving || form.status !== "ACTIVE"}
                      onChange={(e) =>
                        handleChange("isDefault", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="warehouseIsDefault"
                      className="form-check-label fw-semibold"
                    >
                      Default Warehouse
                    </label>
                    {fieldErrors.isDefault && (
                      <div className="invalid-feedback">
                        {fieldErrors.isDefault}
                      </div>
                    )}
                    <div className="form-text">
                      {form.status !== "ACTIVE"
                        ? "Only ACTIVE warehouses can be set as default."
                        : "Setting this clears any previous default warehouse."}
                    </div>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="form-check">
                    <input
                      id="warehouseReceivingEnabled"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isReceivingEnabled}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isReceivingEnabled", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="warehouseReceivingEnabled"
                      className="form-check-label fw-semibold"
                    >
                      Receiving Enabled
                    </label>
                  </div>
                </div>

                <div className="col-md-4">
                  <div className="form-check">
                    <input
                      id="warehouseShippingEnabled"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.isShippingEnabled}
                      disabled={isSaving}
                      onChange={(e) =>
                        handleChange("isShippingEnabled", e.target.checked)
                      }
                    />
                    <label
                      htmlFor="warehouseShippingEnabled"
                      className="form-check-label fw-semibold"
                    >
                      Shipping Enabled
                    </label>
                  </div>
                </div>
              </div>

              <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                Address &amp; Coordinates
              </h6>
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label
                    htmlFor="warehouseAddress1"
                    className="form-label fw-semibold"
                  >
                    Address Line 1
                  </label>
                  <input
                    id="warehouseAddress1"
                    type="text"
                    className="form-control"
                    value={form.addressLine1}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("addressLine1", e.target.value)
                    }
                    placeholder="Street address"
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="warehouseAddress2"
                    className="form-label fw-semibold"
                  >
                    Address Line 2
                  </label>
                  <input
                    id="warehouseAddress2"
                    type="text"
                    className="form-control"
                    value={form.addressLine2}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("addressLine2", e.target.value)
                    }
                    placeholder="Suite, unit, building, etc."
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="warehouseCity"
                    className="form-label fw-semibold"
                  >
                    City
                  </label>
                  <input
                    id="warehouseCity"
                    type="text"
                    className="form-control"
                    value={form.city}
                    disabled={isSaving}
                    onChange={(e) => handleChange("city", e.target.value)}
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="warehouseState"
                    className="form-label fw-semibold"
                  >
                    State / Province
                  </label>
                  <input
                    id="warehouseState"
                    type="text"
                    className="form-control"
                    value={form.stateProvince}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("stateProvince", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="warehousePostalCode"
                    className="form-label fw-semibold"
                  >
                    Postal Code
                  </label>
                  <input
                    id="warehousePostalCode"
                    type="text"
                    maxLength={32}
                    className="form-control"
                    value={form.postalCode}
                    disabled={isSaving}
                    onChange={(e) => handleChange("postalCode", e.target.value)}
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="warehouseCountryCode"
                    className="form-label fw-semibold"
                  >
                    Country Code (ISO-2)
                  </label>
                  <input
                    id="warehouseCountryCode"
                    type="text"
                    maxLength={2}
                    className={`form-control text-uppercase ${fieldErrors.countryCode ? "is-invalid" : ""}`}
                    value={form.countryCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("countryCode", e.target.value.toUpperCase())
                    }
                    placeholder="US"
                  />
                  {fieldErrors.countryCode && (
                    <div className="invalid-feedback">
                      {fieldErrors.countryCode}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="warehouseLatitude"
                    className="form-label fw-semibold"
                  >
                    Latitude (-90 to 90)
                  </label>
                  <input
                    id="warehouseLatitude"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    className={`form-control ${fieldErrors.latitude ? "is-invalid" : ""}`}
                    value={form.latitude}
                    disabled={isSaving}
                    onChange={(e) => handleChange("latitude", e.target.value)}
                    placeholder="e.g. 30.267153"
                  />
                  {fieldErrors.latitude && (
                    <div className="invalid-feedback">
                      {fieldErrors.latitude}
                    </div>
                  )}
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="warehouseLongitude"
                    className="form-label fw-semibold"
                  >
                    Longitude (-180 to 180)
                  </label>
                  <input
                    id="warehouseLongitude"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    className={`form-control ${fieldErrors.longitude ? "is-invalid" : ""}`}
                    value={form.longitude}
                    disabled={isSaving}
                    onChange={(e) => handleChange("longitude", e.target.value)}
                    placeholder="e.g. -97.743057"
                  />
                  {fieldErrors.longitude && (
                    <div className="invalid-feedback">
                      {fieldErrors.longitude}
                    </div>
                  )}
                </div>
              </div>

              <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                Management, Contact &amp; Tax
              </h6>
              <div className="row g-3">
                <div className="col-md-4">
                  <label
                    htmlFor="warehouseManager"
                    className="form-label fw-semibold"
                  >
                    Manager
                  </label>
                  <select
                    id="warehouseManager"
                    className="form-select"
                    value={form.managerUserId}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("managerUserId", e.target.value)
                    }
                  >
                    <option value="">Unassigned</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.email || `User #${user.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehouseContactName"
                    className="form-label fw-semibold"
                  >
                    Contact Name
                  </label>
                  <input
                    id="warehouseContactName"
                    type="text"
                    className="form-control"
                    value={form.contactName}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("contactName", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehousePhone"
                    className="form-label fw-semibold"
                  >
                    Phone
                  </label>
                  <input
                    id="warehousePhone"
                    type="text"
                    maxLength={64}
                    className="form-control"
                    value={form.phone}
                    disabled={isSaving}
                    onChange={(e) => handleChange("phone", e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehouseEmail"
                    className="form-label fw-semibold"
                  >
                    Email
                  </label>
                  <input
                    id="warehouseEmail"
                    type="email"
                    className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
                    value={form.email}
                    disabled={isSaving}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="warehouse@example.com"
                  />
                  {fieldErrors.email && (
                    <div className="invalid-feedback">{fieldErrors.email}</div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehouseTaxJurisdiction"
                    className="form-label fw-semibold"
                  >
                    Tax Jurisdiction Code
                  </label>
                  <input
                    id="warehouseTaxJurisdiction"
                    type="text"
                    maxLength={64}
                    className="form-control"
                    value={form.taxJurisdictionCode}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("taxJurisdictionCode", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="warehouseDefaultTaxRate"
                    className="form-label fw-semibold"
                  >
                    Default Tax Rate (%)
                  </label>
                  <input
                    id="warehouseDefaultTaxRate"
                    type="number"
                    step="0.0001"
                    min="0"
                    max="100"
                    className={`form-control ${fieldErrors.defaultTaxRate ? "is-invalid" : ""}`}
                    value={form.defaultTaxRate}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("defaultTaxRate", e.target.value)
                    }
                    placeholder="e.g. 8.25"
                  />
                  {fieldErrors.defaultTaxRate && (
                    <div className="invalid-feedback">
                      {fieldErrors.defaultTaxRate}
                    </div>
                  )}
                </div>

                <div className="col-12">
                  <label
                    htmlFor="warehouseDockInstructions"
                    className="form-label fw-semibold"
                  >
                    Dock Instructions
                  </label>
                  <textarea
                    id="warehouseDockInstructions"
                    rows="2"
                    className="form-control"
                    value={form.dockInstructions}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("dockInstructions", e.target.value)
                    }
                    placeholder="Delivery hours, dock doors, check-in procedure..."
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
                    : "Create Warehouse"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const WarehouseEditModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const modalKey = data?.id != null ? `wh-${data.id}-${data.updatedAt ?? ""}` : "wh-new";
  return <WarehouseEditModalContent key={modalKey} data={data} {...props} />;
};

export default WarehouseEditModal;
