import { useEffect, useMemo, useState } from "react";
import supplierService from "../suppliers/supplier.service";
import purchaseService from "./purchase.service";
import { formatMoney } from "./purchase.constants";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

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

const buildInitialForm = (data, defaultPurchaseOrderId, defaultUom = "EA") => ({
  purchaseOrderId: toStringValue(
    data?.purchaseOrderId ?? defaultPurchaseOrderId ?? ""
  ),
  itemId: toStringValue(data?.itemId),
  lineNumber: toStringValue(data?.lineNumber),
  description: toStringValue(data?.description),
  minimumOrderQuantity: toStringValue(data?.minimumOrderQuantity),
  quantityOrdered:
    data?.quantityOrdered != null ? String(data.quantityOrdered) : "1",
  unitOfMeasure: toStringValue(data?.unitOfMeasure || defaultUom),
  unitPrice: data?.unitPrice != null ? String(data.unitPrice) : "0",
  requestedDeliveryDate: toDateInput(data?.requestedDeliveryDate),
  leadTimeDays: toStringValue(data?.leadTimeDays),
  workOrderId: toStringValue(data?.workOrderId),
  discountAmount:
    data?.discountAmount != null ? String(data.discountAmount) : "0",
  taxRate: data?.taxRate != null ? String(data.taxRate) : "0",
  expectedDeliveryDate: toDateInput(data?.expectedDeliveryDate),
  notes: toStringValue(data?.notes),
});

const PurchaseOrderItemEditModalContent = ({
  toggle,
  data,
  defaultPurchaseOrder,
  purchaseOrders = [],
  items = [],
  uoms = [],
  workOrders = [],
  onSaved,
}) => {
  const isEditing = Boolean(data?.id != null);
  const lockedPoId = defaultPurchaseOrder?.id ?? null;

  const uomCodes = useMemo(() => {
    const codes = uoms
      .map((u) => String(u?.code ?? "").trim().toUpperCase())
      .filter(Boolean);
    return codes.length > 0 ? codes : ["EA"];
  }, [uoms]);

  const [form, setForm] = useState(() =>
    buildInitialForm(data, lockedPoId, uomCodes[0] || "EA")
  );
  const [supplierItems, setSupplierItems] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const poOptions = useMemo(() => {
    if (
      defaultPurchaseOrder?.id != null &&
      !purchaseOrders.some(
        (po) => String(po.id) === String(defaultPurchaseOrder.id)
      )
    ) {
      return [defaultPurchaseOrder, ...purchaseOrders];
    }
    return purchaseOrders;
  }, [defaultPurchaseOrder, purchaseOrders]);

  const selectedPo = useMemo(
    () =>
      poOptions.find((po) => String(po.id) === String(form.purchaseOrderId)) ||
      null,
    [poOptions, form.purchaseOrderId]
  );

  // Load supplier-specific pricing/MOQ/lead-time defaults for the selected PO's supplier
  useEffect(() => {
    const supplierId = selectedPo?.supplierId;
    if (!supplierId) return undefined;

    let active = true;
    const loadSupplierItems = async () => {
      try {
        const res = await supplierService.getAllSupplierItems({
          supplierId,
          page: 1,
          limit: 100,
        });
        if (active && res && !res.isError) {
          setSupplierItems(extractList(res));
        }
      } catch (err) {
        console.error("Failed to load supplier item pricing:", err);
      }
    };
    loadSupplierItems();
    return () => {
      active = false;
    };
  }, [selectedPo?.supplierId]);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "itemId") {
        const item = items.find((i) => String(i.id) === String(value));
        if (item) {
          if (item.unitOfMeasure) next.unitOfMeasure = item.unitOfMeasure;
          if (!prev.description && item.description) {
            next.description = item.description;
          }
        }
        const matchSi = supplierItems.find(
          (si) => String(si.itemId) === String(value)
        );
        if (matchSi) {
          if (matchSi.unitPrice != null) {
            next.unitPrice = String(matchSi.unitPrice);
          }
          if (matchSi.minimumOrderQuantity != null) {
            next.minimumOrderQuantity = String(matchSi.minimumOrderQuantity);
          }
          if (matchSi.leadTimeDays != null) {
            next.leadTimeDays = String(matchSi.leadTimeDays);
          }
        }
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

  const lineTotalPreview = useMemo(() => {
    const qty = Number(form.quantityOrdered) || 0;
    const price = Number(form.unitPrice) || 0;
    const disc = Number(form.discountAmount) || 0;
    return Math.max(0, Math.round((qty * price - disc) * 100) / 100);
  }, [form.discountAmount, form.quantityOrdered, form.unitPrice]);

  const validate = () => {
    const errors = {};
    if (!form.purchaseOrderId) {
      errors.purchaseOrderId = "Purchase order is required.";
    }
    if (!form.itemId) {
      errors.itemId = "Item is required.";
    }
    if (form.lineNumber.trim() !== "") {
      const ln = Number(form.lineNumber);
      if (!Number.isInteger(ln) || ln < 1) {
        errors.lineNumber = "Line number must be a whole number of 1 or greater.";
      }
    }
    if (form.minimumOrderQuantity.trim() !== "") {
      const moq = Number(form.minimumOrderQuantity);
      if (!Number.isFinite(moq) || moq <= 0) {
        errors.minimumOrderQuantity = "MOQ must be greater than 0.";
      }
    }
    const qty = Number(form.quantityOrdered);
    if (!Number.isFinite(qty) || qty <= 0) {
      errors.quantityOrdered = "Quantity ordered must be greater than 0.";
    }
    if (!form.unitOfMeasure.trim()) {
      errors.unitOfMeasure = "Unit of measure is required.";
    }
    const price = Number(form.unitPrice);
    if (!Number.isFinite(price) || price < 0) {
      errors.unitPrice = "Unit price must be 0 or greater.";
    }
    const disc =
      form.discountAmount.trim() !== "" ? Number(form.discountAmount) : 0;
    if (!Number.isFinite(disc) || disc < 0) {
      errors.discountAmount = "Discount must be 0 or greater.";
    } else if (Number.isFinite(qty) && Number.isFinite(price) && disc > qty * price) {
      errors.discountAmount = "Discount cannot exceed quantity × unit price.";
    }
    const tax = form.taxRate.trim() !== "" ? Number(form.taxRate) : 0;
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      errors.taxRate = "Tax rate must be between 0 and 100.";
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
      purchaseOrderId: Number(form.purchaseOrderId),
      itemId: Number(form.itemId),
      lineNumber:
        form.lineNumber.trim() !== "" ? Number(form.lineNumber.trim()) : null,
      description: trimOrNull(form.description),
      minimumOrderQuantity:
        form.minimumOrderQuantity.trim() !== ""
          ? Number(form.minimumOrderQuantity.trim())
          : null,
      quantityOrdered: Number(form.quantityOrdered),
      unitOfMeasure: form.unitOfMeasure.trim().toUpperCase(),
      unitPrice: Number(form.unitPrice),
      requestedDeliveryDate: form.requestedDeliveryDate || null,
      leadTimeDays:
        form.leadTimeDays.trim() !== ""
          ? Number(form.leadTimeDays.trim())
          : null,
      workOrderId: form.workOrderId !== "" ? Number(form.workOrderId) : null,
      discountAmount:
        form.discountAmount.trim() !== ""
          ? Number(form.discountAmount.trim())
          : 0,
      taxRate: form.taxRate.trim() !== "" ? Number(form.taxRate.trim()) : 0,
      expectedDeliveryDate: form.expectedDeliveryDate || null,
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await purchaseService.updatePurchaseOrderItem(data.id, payload)
        : await purchaseService.createPurchaseOrderItem(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} purchase item.`
        );
        return;
      }

      await onSaved?.(response?.data, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} purchase order item:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} purchase item.`
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const effectiveUomOptions = uomCodes.includes(form.unitOfMeasure)
    ? uomCodes
    : [form.unitOfMeasure, ...uomCodes].filter(Boolean);

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchaseOrderItemEditModalTitle"
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="purchaseOrderItemEditModalTitle">
              {isEditing ? "Edit Purchase Item" : "Add Purchase Item"}
              {defaultPurchaseOrder?.poNumber
                ? ` — ${defaultPurchaseOrder.poNumber}`
                : ""}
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
                <div className="col-md-5">
                  <label
                    htmlFor="poiOrderId"
                    className="form-label fw-semibold"
                  >
                    Purchase Order <span className="text-danger">*</span>
                  </label>
                  <select
                    id="poiOrderId"
                    className={`form-select ${fieldErrors.purchaseOrderId ? "is-invalid" : ""}`}
                    value={form.purchaseOrderId}
                    disabled={isSaving || lockedPoId != null}
                    onChange={(e) =>
                      handleChange("purchaseOrderId", e.target.value)
                    }
                    required
                  >
                    <option value="">Select purchase order...</option>
                    {poOptions.map((po) => (
                      <option key={po.id} value={po.id}>
                        {po.poNumber}
                        {po.supplierName ? ` — ${po.supplierName}` : ""}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.purchaseOrderId && (
                    <div className="invalid-feedback">
                      {fieldErrors.purchaseOrderId}
                    </div>
                  )}
                </div>

                <div className="col-md-5">
                  <label htmlFor="poiItemId" className="form-label fw-semibold">
                    Item <span className="text-danger">*</span>
                  </label>
                  <select
                    id="poiItemId"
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

                <div className="col-md-2">
                  <label
                    htmlFor="poiLineNumber"
                    className="form-label fw-semibold"
                  >
                    Line #
                  </label>
                  <input
                    id="poiLineNumber"
                    type="number"
                    min="1"
                    step="1"
                    className={`form-control ${fieldErrors.lineNumber ? "is-invalid" : ""}`}
                    value={form.lineNumber}
                    disabled={isSaving}
                    onChange={(e) => handleChange("lineNumber", e.target.value)}
                    placeholder="Auto"
                  />
                  {fieldErrors.lineNumber && (
                    <div className="invalid-feedback">
                      {fieldErrors.lineNumber}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label htmlFor="poiQty" className="form-label fw-semibold">
                    Qty Ordered <span className="text-danger">*</span>
                  </label>
                  <input
                    id="poiQty"
                    type="number"
                    step="any"
                    min="0.000001"
                    className={`form-control ${fieldErrors.quantityOrdered ? "is-invalid" : ""}`}
                    value={form.quantityOrdered}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("quantityOrdered", e.target.value)
                    }
                    required
                  />
                  {fieldErrors.quantityOrdered && (
                    <div className="invalid-feedback">
                      {fieldErrors.quantityOrdered}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label htmlFor="poiUom" className="form-label fw-semibold">
                    UOM <span className="text-danger">*</span>
                  </label>
                  <select
                    id="poiUom"
                    className={`form-select ${fieldErrors.unitOfMeasure ? "is-invalid" : ""}`}
                    value={form.unitOfMeasure}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("unitOfMeasure", e.target.value)
                    }
                    required
                  >
                    {effectiveUomOptions.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.unitOfMeasure && (
                    <div className="invalid-feedback">
                      {fieldErrors.unitOfMeasure}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poiUnitPrice"
                    className="form-label fw-semibold"
                  >
                    Unit Price <span className="text-danger">*</span>
                  </label>
                  <input
                    id="poiUnitPrice"
                    type="number"
                    step="any"
                    min="0"
                    className={`form-control ${fieldErrors.unitPrice ? "is-invalid" : ""}`}
                    value={form.unitPrice}
                    disabled={isSaving}
                    onChange={(e) => handleChange("unitPrice", e.target.value)}
                    required
                  />
                  {fieldErrors.unitPrice && (
                    <div className="invalid-feedback">
                      {fieldErrors.unitPrice}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label className="form-label fw-semibold">Line Total</label>
                  <input
                    className="form-control fw-bold"
                    value={formatMoney(
                      lineTotalPreview,
                      selectedPo?.currencyCode || "USD"
                    )}
                    readOnly
                    disabled
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poiDiscount"
                    className="form-label fw-semibold"
                  >
                    Discount Amount
                  </label>
                  <input
                    id="poiDiscount"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`form-control ${fieldErrors.discountAmount ? "is-invalid" : ""}`}
                    value={form.discountAmount}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("discountAmount", e.target.value)
                    }
                  />
                  {fieldErrors.discountAmount && (
                    <div className="invalid-feedback">
                      {fieldErrors.discountAmount}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poiTaxRate"
                    className="form-label fw-semibold"
                  >
                    Tax Rate (%)
                  </label>
                  <input
                    id="poiTaxRate"
                    type="number"
                    step="0.0001"
                    min="0"
                    max="100"
                    className={`form-control ${fieldErrors.taxRate ? "is-invalid" : ""}`}
                    value={form.taxRate}
                    disabled={isSaving}
                    onChange={(e) => handleChange("taxRate", e.target.value)}
                  />
                  {fieldErrors.taxRate && (
                    <div className="invalid-feedback">
                      {fieldErrors.taxRate}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label htmlFor="poiMoq" className="form-label fw-semibold">
                    Min Order Qty
                  </label>
                  <input
                    id="poiMoq"
                    type="number"
                    step="any"
                    min="0.000001"
                    className={`form-control ${fieldErrors.minimumOrderQuantity ? "is-invalid" : ""}`}
                    value={form.minimumOrderQuantity}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("minimumOrderQuantity", e.target.value)
                    }
                  />
                  {fieldErrors.minimumOrderQuantity && (
                    <div className="invalid-feedback">
                      {fieldErrors.minimumOrderQuantity}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poiLeadTime"
                    className="form-label fw-semibold"
                  >
                    Lead Time (Days)
                  </label>
                  <input
                    id="poiLeadTime"
                    type="number"
                    step="1"
                    min="0"
                    className={`form-control ${fieldErrors.leadTimeDays ? "is-invalid" : ""}`}
                    value={form.leadTimeDays}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("leadTimeDays", e.target.value)
                    }
                  />
                  {fieldErrors.leadTimeDays && (
                    <div className="invalid-feedback">
                      {fieldErrors.leadTimeDays}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poiReqDelivery"
                    className="form-label fw-semibold"
                  >
                    Requested Delivery
                  </label>
                  <input
                    id="poiReqDelivery"
                    type="date"
                    className="form-control"
                    value={form.requestedDeliveryDate}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("requestedDeliveryDate", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poiExpDelivery"
                    className="form-label fw-semibold"
                  >
                    Expected Delivery
                  </label>
                  <input
                    id="poiExpDelivery"
                    type="date"
                    className="form-control"
                    value={form.expectedDeliveryDate}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("expectedDeliveryDate", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poiWorkOrderId"
                    className="form-label fw-semibold"
                  >
                    Work Order
                  </label>
                  <select
                    id="poiWorkOrderId"
                    className="form-select"
                    value={form.workOrderId}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("workOrderId", e.target.value)
                    }
                  >
                    <option value="">None</option>
                    {workOrders.map((wo) => (
                      <option key={wo.id} value={wo.id}>
                        {wo.workOrderNumber || `WO #${wo.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12">
                  <label
                    htmlFor="poiDescription"
                    className="form-label fw-semibold"
                  >
                    Description
                  </label>
                  <input
                    id="poiDescription"
                    type="text"
                    className="form-control"
                    value={form.description}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("description", e.target.value)
                    }
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="poiNotes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    id="poiNotes"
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
                    ? "Save Purchase Item"
                    : "Add Purchase Item"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const PurchaseOrderItemEditModal = ({
  isOpen,
  data,
  defaultPurchaseOrder,
  ...props
}) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null
      ? `poi-${data.id}-${data.updatedAt ?? ""}`
      : `poi-new-${defaultPurchaseOrder?.id ?? "any"}`;
  return (
    <PurchaseOrderItemEditModalContent
      key={modalKey}
      data={data}
      defaultPurchaseOrder={defaultPurchaseOrder}
      {...props}
    />
  );
};

export default PurchaseOrderItemEditModal;
