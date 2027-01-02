import { useMemo, useState } from "react";
import authService from "../Auth/auth.service";
import purchaseService from "./purchase.service";
import {
  PURCHASE_ORDER_STATUSES,
  formatLabel,
  formatMoney,
} from "./purchase.constants";

const CURRENCY_REGEX = /^[A-Za-z]{3}$/;

const getTodayIso = () => new Date().toISOString().slice(0, 10);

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

const createEmptyDraftLine = (seed, defaultUom = "EA") => ({
  key: `po-line-${seed}`,
  itemId: "",
  description: "",
  quantityOrdered: "1",
  unitOfMeasure: defaultUom,
  unitPrice: "0",
  discountAmount: "0",
  taxRate: "0",
  minimumOrderQuantity: "",
  leadTimeDays: "",
  requestedDeliveryDate: "",
  expectedDeliveryDate: "",
  workOrderId: "",
  notes: "",
});

const buildInitialForm = (data, defaultBuyerId, defaultWarehouseId) => ({
  poNumber: toStringValue(data?.poNumber),
  supplierId: toStringValue(data?.supplierId),
  status: data?.status || "DRAFT",
  orderDate: toDateInput(data?.orderDate) || getTodayIso(),
  expectedDeliveryDate: toDateInput(data?.expectedDeliveryDate),
  paymentTerms: toStringValue(data?.paymentTerms),
  supplierReference: toStringValue(data?.supplierReference),
  currencyCode: toStringValue(data?.currencyCode || "USD"),
  shippingMethod: toStringValue(data?.shippingMethod),
  shippingAddressId: toStringValue(
    data?.shippingAddressId ?? (!data?.id ? defaultWarehouseId : "")
  ),
  billingAddressId: toStringValue(
    data?.billingAddressId ?? (!data?.id ? defaultWarehouseId : "")
  ),
  buyerId: toStringValue(data?.buyerId ?? (!data?.id ? defaultBuyerId : "")),
  shippingCost: data?.shippingCost != null ? String(data.shippingCost) : "0",
  discountAmount:
    data?.discountAmount != null ? String(data.discountAmount) : "0",
  notes: toStringValue(data?.notes),
});

const PurchaseOrderEditModalContent = ({
  toggle,
  data,
  suppliers = [],
  warehouses = [],
  users = [],
  items = [],
  uoms = [],
  workOrders = [],
  onSaved,
  title,
}) => {
  const isEditing = Boolean(data?.id != null);

  const currentUserId = useMemo(() => {
    const current = authService.userValue;
    if (current?.id != null) return String(current.id);
    if (current?.userId != null) return String(current.userId);
    if (current?.email) {
      const matched = users.find(
        (u) =>
          String(u?.email ?? "").toLowerCase() ===
          String(current.email).toLowerCase()
      );
      if (matched?.id != null) return String(matched.id);
    }
    return "";
  }, [users]);

  const defaultWarehouseId = useMemo(() => {
    const def = warehouses.find((w) => w?.isDefault);
    return def?.id != null ? String(def.id) : "";
  }, [warehouses]);

  const [form, setForm] = useState(() =>
    buildInitialForm(data, currentUserId, defaultWarehouseId)
  );
  const [draftLines, setDraftLines] = useState([]);
  const [lineSeed, setLineSeed] = useState(1);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const itemsById = useMemo(
    () => Object.fromEntries(items.map((item) => [String(item.id), item])),
    [items]
  );

  const uomCodes = useMemo(() => {
    const codes = uoms
      .map((u) => String(u?.code ?? "").trim().toUpperCase())
      .filter(Boolean);
    return codes.length > 0 ? codes : ["EA"];
  }, [uoms]);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "supplierId" && !isEditing) {
        const selected = suppliers.find((s) => String(s.id) === String(value));
        if (selected) {
          if (!prev.paymentTerms && selected.paymentTerms) {
            next.paymentTerms = selected.paymentTerms;
          }
          if (selected.currencyCode) {
            next.currencyCode = selected.currencyCode;
          }
          if (!prev.shippingMethod && selected.defaultShippingMethod) {
            next.shippingMethod = selected.defaultShippingMethod;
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

  const handleAddDraftLine = () => {
    setDraftLines((prev) => [
      ...prev,
      createEmptyDraftLine(lineSeed, uomCodes[0] || "EA"),
    ]);
    setLineSeed((prev) => prev + 1);
  };

  const handleRemoveDraftLine = (index) => {
    setDraftLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleDraftLineChange = (index, field, value) => {
    setDraftLines((prev) =>
      prev.map((line, idx) => {
        if (idx !== index) return line;
        const next = { ...line, [field]: value };
        if (field === "itemId") {
          const item = itemsById[String(value)];
          if (item) {
            if (item.unitOfMeasure) next.unitOfMeasure = item.unitOfMeasure;
            if (!line.description && item.description) {
              next.description = item.description;
            }
          }
        }
        return next;
      })
    );
  };

  const totalsPreview = useMemo(() => {
    if (isEditing) return null;
    let subtotal = 0;
    let taxAmount = 0;
    for (const line of draftLines) {
      const qty = Number(line.quantityOrdered) || 0;
      const price = Number(line.unitPrice) || 0;
      const disc = Number(line.discountAmount) || 0;
      const taxRate = Number(line.taxRate) || 0;
      const lineTotal = Math.max(0, Math.round((qty * price - disc) * 100) / 100);
      subtotal += lineTotal;
      taxAmount += Math.round(lineTotal * (taxRate / 100) * 100) / 100;
    }
    const shipping = Number(form.shippingCost) || 0;
    const discount = Number(form.discountAmount) || 0;
    const total = Math.max(
      0,
      Math.round((subtotal + taxAmount + shipping - discount) * 100) / 100
    );
    return { subtotal, taxAmount, total };
  }, [draftLines, form.discountAmount, form.shippingCost, isEditing]);

  const validate = () => {
    const errors = {};
    if (isEditing && !form.poNumber.trim()) {
      errors.poNumber = "PO number is required.";
    }
    if (!form.supplierId) {
      errors.supplierId = "Supplier is required.";
    }
    if (!form.orderDate) {
      errors.orderDate = "Order date is required.";
    }
    if (
      form.orderDate &&
      form.expectedDeliveryDate &&
      form.expectedDeliveryDate < form.orderDate
    ) {
      errors.expectedDeliveryDate =
        "Expected delivery date must be on or after order date.";
    }
    const currency = form.currencyCode.trim();
    if (!currency || !CURRENCY_REGEX.test(currency)) {
      errors.currencyCode = "Currency must be a 3-letter ISO code (e.g. USD).";
    }
    if (form.shippingCost.trim() !== "") {
      const sc = Number(form.shippingCost);
      if (!Number.isFinite(sc) || sc < 0) {
        errors.shippingCost = "Shipping cost must be 0 or greater.";
      }
    }
    if (form.discountAmount.trim() !== "") {
      const da = Number(form.discountAmount);
      if (!Number.isFinite(da) || da < 0) {
        errors.discountAmount = "Discount amount must be 0 or greater.";
      }
    }

    if (!isEditing) {
      for (let i = 0; i < draftLines.length; i += 1) {
        const line = draftLines[i];
        const prefix = `Line #${i + 1}`;
        if (!line.itemId) {
          errors.lines = `${prefix}: select an item.`;
          break;
        }
        const qty = Number(line.quantityOrdered);
        if (!Number.isFinite(qty) || qty <= 0) {
          errors.lines = `${prefix}: quantity ordered must be greater than 0.`;
          break;
        }
        if (!String(line.unitOfMeasure ?? "").trim()) {
          errors.lines = `${prefix}: unit of measure is required.`;
          break;
        }
        const price = Number(line.unitPrice);
        if (!Number.isFinite(price) || price < 0) {
          errors.lines = `${prefix}: unit price must be 0 or greater.`;
          break;
        }
        const disc =
          line.discountAmount.trim() !== "" ? Number(line.discountAmount) : 0;
        if (!Number.isFinite(disc) || disc < 0 || disc > qty * price) {
          errors.lines = `${prefix}: discount must be between 0 and line gross amount.`;
          break;
        }
        const tax = line.taxRate.trim() !== "" ? Number(line.taxRate) : 0;
        if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
          errors.lines = `${prefix}: tax rate must be between 0 and 100.`;
          break;
        }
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
      if (errors.lines) setSubmitError(errors.lines);
      return;
    }

    const payload = {
      poNumber: trimOrNull(form.poNumber)?.toUpperCase() ?? null,
      supplierId: Number(form.supplierId),
      status: form.status,
      orderDate: form.orderDate,
      expectedDeliveryDate: form.expectedDeliveryDate || null,
      paymentTerms: trimOrNull(form.paymentTerms),
      supplierReference: trimOrNull(form.supplierReference),
      currencyCode: form.currencyCode.trim().toUpperCase(),
      shippingMethod: trimOrNull(form.shippingMethod),
      shippingAddressId:
        form.shippingAddressId !== "" ? Number(form.shippingAddressId) : null,
      billingAddressId:
        form.billingAddressId !== "" ? Number(form.billingAddressId) : null,
      buyerId: form.buyerId !== "" ? Number(form.buyerId) : null,
      shippingCost:
        form.shippingCost.trim() !== "" ? Number(form.shippingCost.trim()) : 0,
      discountAmount:
        form.discountAmount.trim() !== ""
          ? Number(form.discountAmount.trim())
          : 0,
      notes: trimOrNull(form.notes),
    };

    setIsSaving(true);
    try {
      const response = isEditing
        ? await purchaseService.updatePurchaseOrder(data.id, payload)
        : await purchaseService.createPurchaseOrder(payload);

      if (response?.isError) {
        setSubmitError(
          response?.data?.message ||
            `Failed to ${isEditing ? "update" : "create"} purchase order.`
        );
        return;
      }

      let savedOrder = response?.data;

      if (!isEditing && savedOrder?.id != null && draftLines.length > 0) {
        for (let i = 0; i < draftLines.length; i += 1) {
          const line = draftLines[i];
          const itemPayload = {
            purchaseOrderId: savedOrder.id,
            itemId: Number(line.itemId),
            lineNumber: i + 1,
            description: trimOrNull(line.description),
            minimumOrderQuantity:
              line.minimumOrderQuantity.trim() !== ""
                ? Number(line.minimumOrderQuantity.trim())
                : null,
            quantityOrdered: Number(line.quantityOrdered),
            unitOfMeasure: line.unitOfMeasure.trim().toUpperCase(),
            unitPrice: Number(line.unitPrice),
            requestedDeliveryDate: line.requestedDeliveryDate || null,
            leadTimeDays:
              line.leadTimeDays.trim() !== ""
                ? Number(line.leadTimeDays.trim())
                : null,
            workOrderId:
              line.workOrderId !== "" ? Number(line.workOrderId) : null,
            discountAmount:
              line.discountAmount.trim() !== ""
                ? Number(line.discountAmount.trim())
                : 0,
            taxRate:
              line.taxRate.trim() !== "" ? Number(line.taxRate.trim()) : 0,
            expectedDeliveryDate: line.expectedDeliveryDate || null,
            notes: trimOrNull(line.notes),
          };
          const lineRes =
            await purchaseService.createPurchaseOrderItem(itemPayload);
          if (lineRes?.isError) {
            setSubmitError(
              `Purchase order ${savedOrder.poNumber} was created, but Line #${i + 1} failed: ${
                lineRes?.data?.message || "Unknown error"
              }`
            );
            await onSaved?.(savedOrder, false);
            return;
          }
        }
        const refreshed = await purchaseService.getPurchaseOrderById(
          savedOrder.id
        );
        if (refreshed && !refreshed.isError && refreshed.data) {
          savedOrder = refreshed.data;
        }
      }

      await onSaved?.(savedOrder, isEditing);
      toggle();
    } catch (err) {
      console.error(
        `Failed to ${isEditing ? "update" : "create"} purchase order:`,
        err
      );
      setSubmitError(
        getErrorMessage(
          err,
          `Failed to ${isEditing ? "update" : "create"} purchase order.`
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const modalTitle =
    title ||
    (isEditing
      ? `Edit Purchase Order: ${data.poNumber}`
      : "Create Purchase Order");
  const currency = form.currencyCode.trim().toUpperCase() || "USD";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchaseOrderEditModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="purchaseOrderEditModalTitle">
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
                Purchase Order Details
              </h6>
              <div className="row g-3 mb-4">
                <div className="col-md-3">
                  <label htmlFor="poNumber" className="form-label fw-semibold">
                    PO Number{" "}
                    {isEditing && <span className="text-danger">*</span>}
                  </label>
                  <input
                    id="poNumber"
                    type="text"
                    maxLength={64}
                    className={`form-control text-uppercase ${fieldErrors.poNumber ? "is-invalid" : ""}`}
                    value={form.poNumber}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("poNumber", e.target.value.toUpperCase())
                    }
                    placeholder={isEditing ? "PO-..." : "Auto-generated if blank"}
                    required={isEditing}
                  />
                  {fieldErrors.poNumber && (
                    <div className="invalid-feedback">
                      {fieldErrors.poNumber}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poSupplierId"
                    className="form-label fw-semibold"
                  >
                    Supplier <span className="text-danger">*</span>
                  </label>
                  <select
                    id="poSupplierId"
                    className={`form-select ${fieldErrors.supplierId ? "is-invalid" : ""}`}
                    value={form.supplierId}
                    disabled={isSaving}
                    onChange={(e) => handleChange("supplierId", e.target.value)}
                    required
                  >
                    <option value="">Select supplier...</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.supplierCode
                          ? `${sup.supplierCode} — ${sup.name}`
                          : sup.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.supplierId && (
                    <div className="invalid-feedback">
                      {fieldErrors.supplierId}
                    </div>
                  )}
                </div>

                <div className="col-md-2">
                  <label htmlFor="poStatus" className="form-label fw-semibold">
                    Status
                  </label>
                  <select
                    id="poStatus"
                    className="form-select"
                    value={form.status}
                    disabled={isSaving}
                    onChange={(e) => handleChange("status", e.target.value)}
                  >
                    {PURCHASE_ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-3">
                  <label htmlFor="poBuyerId" className="form-label fw-semibold">
                    Buyer
                  </label>
                  <select
                    id="poBuyerId"
                    className="form-select"
                    value={form.buyerId}
                    disabled={isSaving}
                    onChange={(e) => handleChange("buyerId", e.target.value)}
                  >
                    <option value="">Default (Current User)</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.email || `User #${user.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poOrderDate"
                    className="form-label fw-semibold"
                  >
                    Order Date <span className="text-danger">*</span>
                  </label>
                  <input
                    id="poOrderDate"
                    type="date"
                    className={`form-control ${fieldErrors.orderDate ? "is-invalid" : ""}`}
                    value={form.orderDate}
                    disabled={isSaving}
                    onChange={(e) => handleChange("orderDate", e.target.value)}
                    required
                  />
                  {fieldErrors.orderDate && (
                    <div className="invalid-feedback">
                      {fieldErrors.orderDate}
                    </div>
                  )}
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="poExpectedDeliveryDate"
                    className="form-label fw-semibold"
                  >
                    Expected Delivery Date
                  </label>
                  <input
                    id="poExpectedDeliveryDate"
                    type="date"
                    className={`form-control ${fieldErrors.expectedDeliveryDate ? "is-invalid" : ""}`}
                    value={form.expectedDeliveryDate}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("expectedDeliveryDate", e.target.value)
                    }
                  />
                  {fieldErrors.expectedDeliveryDate && (
                    <div className="invalid-feedback">
                      {fieldErrors.expectedDeliveryDate}
                    </div>
                  )}
                </div>

                <div className="col-md-2">
                  <label
                    htmlFor="poCurrencyCode"
                    className="form-label fw-semibold"
                  >
                    Currency <span className="text-danger">*</span>
                  </label>
                  <input
                    id="poCurrencyCode"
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
                  <label
                    htmlFor="poPaymentTerms"
                    className="form-label fw-semibold"
                  >
                    Payment Terms
                  </label>
                  <input
                    id="poPaymentTerms"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.paymentTerms}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("paymentTerms", e.target.value)
                    }
                    placeholder="NET 30"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poSupplierRef"
                    className="form-label fw-semibold"
                  >
                    Supplier Reference
                  </label>
                  <input
                    id="poSupplierRef"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.supplierReference}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("supplierReference", e.target.value)
                    }
                    placeholder="Quote / Sales Order #"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poShippingMethod"
                    className="form-label fw-semibold"
                  >
                    Shipping Method
                  </label>
                  <input
                    id="poShippingMethod"
                    type="text"
                    maxLength={100}
                    className="form-control"
                    value={form.shippingMethod}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("shippingMethod", e.target.value)
                    }
                    placeholder="UPS Ground"
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poShippingAddressId"
                    className="form-label fw-semibold"
                  >
                    Shipping Warehouse
                  </label>
                  <select
                    id="poShippingAddressId"
                    className="form-select"
                    value={form.shippingAddressId}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("shippingAddressId", e.target.value)
                    }
                  >
                    <option value="">Default Warehouse</option>
                    {warehouses.map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.name}
                        {wh.isDefault ? " (Default)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poBillingAddressId"
                    className="form-label fw-semibold"
                  >
                    Billing Warehouse
                  </label>
                  <select
                    id="poBillingAddressId"
                    className="form-select"
                    value={form.billingAddressId}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("billingAddressId", e.target.value)
                    }
                  >
                    <option value="">None</option>
                    {warehouses.map((wh) => (
                      <option key={wh.id} value={wh.id}>
                        {wh.name}
                        {wh.isDefault ? " (Default)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poShippingCost"
                    className="form-label fw-semibold"
                  >
                    Shipping Cost
                  </label>
                  <input
                    id="poShippingCost"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`form-control ${fieldErrors.shippingCost ? "is-invalid" : ""}`}
                    value={form.shippingCost}
                    disabled={isSaving}
                    onChange={(e) =>
                      handleChange("shippingCost", e.target.value)
                    }
                  />
                  {fieldErrors.shippingCost && (
                    <div className="invalid-feedback">
                      {fieldErrors.shippingCost}
                    </div>
                  )}
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="poDiscountAmount"
                    className="form-label fw-semibold"
                  >
                    Order Discount Amount
                  </label>
                  <input
                    id="poDiscountAmount"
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

                <div className="col-12">
                  <label htmlFor="poNotes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    id="poNotes"
                    rows="2"
                    className="form-control"
                    value={form.notes}
                    disabled={isSaving}
                    onChange={(e) => handleChange("notes", e.target.value)}
                    placeholder="Optional purchase order notes..."
                  />
                </div>
              </div>

              {!isEditing && (
                <>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div>
                      <h6 className="mb-0">Purchase Items</h6>
                      <small className="text-muted">
                        Optionally add line items now, or add them after creating
                        the purchase order.
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={isSaving}
                      onClick={handleAddDraftLine}
                    >
                      <i className="bi bi-plus-square me-1" />
                      Add Purchase Item
                    </button>
                  </div>

                  {draftLines.length > 0 && (
                    <div className="d-flex flex-column gap-3 mb-3">
                      {draftLines.map((line, index) => {
                        const qty = Number(line.quantityOrdered) || 0;
                        const price = Number(line.unitPrice) || 0;
                        const disc = Number(line.discountAmount) || 0;
                        const previewLineTotal = Math.max(
                          0,
                          Math.round((qty * price - disc) * 100) / 100
                        );
                        const rowUoms = uomCodes.includes(line.unitOfMeasure)
                          ? uomCodes
                          : [line.unitOfMeasure, ...uomCodes].filter(Boolean);

                        return (
                          <div className="card" key={line.key}>
                            <div className="card-header py-2 d-flex justify-content-between align-items-center">
                              <span className="fw-semibold">
                                Line #{index + 1} — Total:{" "}
                                {formatMoney(previewLineTotal, currency)}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                disabled={isSaving}
                                onClick={() => handleRemoveDraftLine(index)}
                              >
                                Remove
                              </button>
                            </div>
                            <div className="card-body py-2">
                              <div className="row g-2">
                                <div className="col-md-4">
                                  <label className="form-label small fw-semibold mb-1">
                                    Item <span className="text-danger">*</span>
                                  </label>
                                  <select
                                    className="form-select form-select-sm"
                                    value={line.itemId}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "itemId",
                                        e.target.value
                                      )
                                    }
                                  >
                                    <option value="">Select item...</option>
                                    {items.map((item) => (
                                      <option key={item.id} value={item.id}>
                                        {item.itemNumber}
                                        {item.name ? ` — ${item.name}` : ""}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="col-md-2">
                                  <label className="form-label small fw-semibold mb-1">
                                    Qty <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0.000001"
                                    className="form-control form-control-sm"
                                    value={line.quantityOrdered}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "quantityOrdered",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="col-md-2">
                                  <label className="form-label small fw-semibold mb-1">
                                    UOM <span className="text-danger">*</span>
                                  </label>
                                  <select
                                    className="form-select form-select-sm"
                                    value={line.unitOfMeasure}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "unitOfMeasure",
                                        e.target.value
                                      )
                                    }
                                  >
                                    {rowUoms.map((code) => (
                                      <option key={code} value={code}>
                                        {code}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="col-md-2">
                                  <label className="form-label small fw-semibold mb-1">
                                    Unit Price
                                  </label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0"
                                    className="form-control form-control-sm"
                                    value={line.unitPrice}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "unitPrice",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="col-md-2">
                                  <label className="form-label small fw-semibold mb-1">
                                    Tax %
                                  </label>
                                  <input
                                    type="number"
                                    step="0.0001"
                                    min="0"
                                    max="100"
                                    className="form-control form-control-sm"
                                    value={line.taxRate}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "taxRate",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="col-md-2">
                                  <label className="form-label small fw-semibold mb-1">
                                    Discount
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="form-control form-control-sm"
                                    value={line.discountAmount}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "discountAmount",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="col-md-3">
                                  <label className="form-label small fw-semibold mb-1">
                                    Expected Delivery
                                  </label>
                                  <input
                                    type="date"
                                    className="form-control form-control-sm"
                                    value={line.expectedDeliveryDate}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "expectedDeliveryDate",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="col-md-3">
                                  <label className="form-label small fw-semibold mb-1">
                                    Work Order
                                  </label>
                                  <select
                                    className="form-select form-select-sm"
                                    value={line.workOrderId}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "workOrderId",
                                        e.target.value
                                      )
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

                                <div className="col-md-4">
                                  <label className="form-label small fw-semibold mb-1">
                                    Description
                                  </label>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    value={line.description}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleDraftLineChange(
                                        index,
                                        "description",
                                        e.target.value
                                      )
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {totalsPreview && (
                        <div className="alert alert-light border d-flex justify-content-end gap-4 py-2 mb-0">
                          <span>
                            Subtotal:{" "}
                            <strong>
                              {formatMoney(totalsPreview.subtotal, currency)}
                            </strong>
                          </span>
                          <span>
                            Est. Tax:{" "}
                            <strong>
                              {formatMoney(totalsPreview.taxAmount, currency)}
                            </strong>
                          </span>
                          <span>
                            Est. Total:{" "}
                            <strong>
                              {formatMoney(totalsPreview.total, currency)}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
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
                    : "Create Purchase Order"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const PurchaseOrderEditModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const modalKey =
    data?.id != null ? `po-${data.id}-${data.updatedAt ?? ""}` : "po-new";
  return (
    <PurchaseOrderEditModalContent key={modalKey} data={data} {...props} />
  );
};

export default PurchaseOrderEditModal;
