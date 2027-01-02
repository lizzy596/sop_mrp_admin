import { useCallback, useEffect, useMemo, useState } from "react";
import allocationService from "../Allocations/allocation.service";
import itemService from "../Item/item.service";
import itemIntakeService from "../ItemIntake/itemIntake.service";
import adjustmentCodeService from "../Labels/AdjustmentCodes/adjustmentCode.service";
import transactionTypeService from "../Labels/TransactionTypes/transactionType.service";
import inventoryAdjustmentService from "./inventoryAdjustment.service";

const ALLOWED_ADJUSTMENT_TXN_TYPES = [
  "ADJUSTMENT",
  "SCRAP",
  "TRANSFER_IN",
  "TRANSFER_OUT",
];

const ADJUSTMENT_MODES = [
  { value: "NEGATIVE_INTAKE", label: "Decrease Warehouse Stock (-)" },
  { value: "POSITIVE", label: "Increase Stock / New Intake (+)" },
  { value: "CLOSE_ALLOCATION", label: "Close Open Allocation (-)" },
];

const getTodayIso = () => new Date().toISOString().slice(0, 10);

const createIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `adj-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const createEmptyLine = (seed) => ({
  key: `line-${seed}`,
  itemId: "",
  mode: "NEGATIVE_INTAKE",
  itemIntakeId: "",
  allocationId: "",
  quantity: "",
  allocationQuantity: "",
  lotNumber: "",
  sectionNumber: "",
  serialNumber: "",
  expirationDate: "",
  notes: "",
});

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const formatIntakeOption = (intake) => {
  const rem =
    intake?.remainingConsumableQuantity ?? intake?.consumableQuantity ?? 0;
  const uom = intake?.consumableUnitOfMeasure ?? intake?.unitOfMeasure ?? "";
  const details = [`#${intake.id}`, `${rem} ${uom} rem`];
  if (intake?.lotNumber) details.push(`Lot: ${intake.lotNumber}`);
  if (intake?.serialNumber) details.push(`SN: ${intake.serialNumber}`);
  if (intake?.expirationDate) details.push(`Exp: ${intake.expirationDate}`);
  return details.join(" | ");
};

const formatAllocationOption = (alloc) => {
  const details = [
    `#${alloc.id}`,
    `${alloc.consumableQuantity} ${alloc.consumableUnitOfMeasure ?? ""}`,
  ];
  if (alloc?.assignedToEmail) details.push(alloc.assignedToEmail);
  if (alloc?.lotNumbers?.length) details.push(`Lot: ${alloc.lotNumbers.join(",")}`);
  if (alloc?.serialNumbers?.length) {
    details.push(`SN: ${alloc.serialNumbers.join(",")}`);
  }
  return details.join(" | ");
};

const InventoryAdjustmentCreateModalContent = ({
  toggle,
  onCreated,
  title = "Create Inventory Adjustment",
}) => {
  const [transactionTypeCode, setTransactionTypeCode] = useState("ADJUSTMENT");
  const [reasonCode, setReasonCode] = useState("");
  const [reasonNotes, setReasonNotes] = useState("");
  const [adjustmentDate, setAdjustmentDate] = useState(getTodayIso);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState(() => [createEmptyLine(1)]);
  const [lineSeed, setLineSeed] = useState(2);

  const [items, setItems] = useState([]);
  const [transactionTypes, setTransactionTypes] = useState([]);
  const [reasonCodes, setReasonCodes] = useState([]);
  const [intakesByItemId, setIntakesByItemId] = useState({});
  const [allocationsByItemId, setAllocationsByItemId] = useState({});
  const [loadingRefData, setLoadingRefData] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const itemsById = useMemo(
    () => Object.fromEntries(items.map((item) => [String(item.id), item])),
    [items]
  );

  // Load items, transaction types, and adjustment reason codes
  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      setLoadingRefData(true);
      try {
        const [itemsRes, typesRes, reasonsRes] = await Promise.all([
          itemService.getAllItems({ page: 1, limit: 1000 }),
          transactionTypeService.getAllTransactionTypes(),
          adjustmentCodeService.getAllAdjustmentCodes(),
        ]);
        if (!active) return;

        if (itemsRes && !itemsRes.isError) {
          setItems(extractList(itemsRes));
        }

        if (typesRes && !typesRes.isError) {
          const allowed = extractList(typesRes).filter((t) =>
            ALLOWED_ADJUSTMENT_TXN_TYPES.includes(
              String(t?.code ?? "").toUpperCase()
            )
          );
          setTransactionTypes(allowed);
        }

        if (reasonsRes && !reasonsRes.isError) {
          const codes = extractList(reasonsRes);
          setReasonCodes(codes);
          if (codes.length > 0) {
            setReasonCode((prev) => prev || codes[0].code);
          }
        }
      } catch (err) {
        console.error(
          "Failed to load reference data for inventory adjustment:",
          err
        );
        if (active) {
          setError("Failed to load reference data for inventory adjustment.");
        }
      } finally {
        if (active) setLoadingRefData(false);
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  // Load intakes & open allocations on demand when an item is chosen on a line
  const loadItemSources = useCallback(
    async (item) => {
      if (!item?.id) return;
      const key = String(item.id);

      if (intakesByItemId[key] === undefined) {
        try {
          const res = await itemIntakeService.getItemIntakes(
            item.itemNumber,
            "AVAILABLE"
          );
          const list =
            res && !res.isError
              ? extractList(res).filter(
                  (i) =>
                    Number(
                      i?.remainingConsumableQuantity ?? i?.consumableQuantity ?? 0
                    ) > 0
                )
              : [];
          setIntakesByItemId((prev) => ({ ...prev, [key]: list }));
        } catch (err) {
          console.error("Failed to load item intakes:", err);
          setIntakesByItemId((prev) => ({ ...prev, [key]: [] }));
        }
      }

      if (allocationsByItemId[key] === undefined) {
        try {
          const res = await allocationService.getAllAllocations({
            itemId: item.id,
            status: "OPEN",
            allocation_type: "CHECKED_OUT",
            page: 1,
            limit: 100,
          });
          const list =
            res && !res.isError
              ? extractList(res).filter(
                  (a) =>
                    a?.allocationType === "CHECKED_OUT" && a?.status === "OPEN"
                )
              : [];
          setAllocationsByItemId((prev) => ({ ...prev, [key]: list }));
        } catch (err) {
          console.error("Failed to load open allocations:", err);
          setAllocationsByItemId((prev) => ({ ...prev, [key]: [] }));
        }
      }
    },
    [allocationsByItemId, intakesByItemId]
  );

  const updateLine = useCallback(
    (index, patch) => {
      setLines((prev) =>
        prev.map((line, idx) => (idx === index ? { ...line, ...patch } : line))
      );
    },
    []
  );

  const handleLineItemChange = useCallback(
    (index, nextItemId) => {
      const selected = itemsById[nextItemId] || null;
      updateLine(index, {
        itemId: nextItemId,
        itemIntakeId: "",
        allocationId: "",
        quantity:
          selected?.trackedBy === "SERIAL" &&
          lines[index]?.mode === "POSITIVE"
            ? "1"
            : "",
        allocationQuantity: "",
        lotNumber: "",
        sectionNumber: "",
        serialNumber: "",
        expirationDate: "",
      });
      if (selected) {
        loadItemSources(selected);
      }
    },
    [itemsById, lines, loadItemSources, updateLine]
  );

  const handleLineModeChange = useCallback(
    (index, nextMode) => {
      const selected = itemsById[lines[index]?.itemId] || null;
      updateLine(index, {
        mode: nextMode,
        itemIntakeId: "",
        allocationId: "",
        quantity:
          nextMode === "POSITIVE" && selected?.trackedBy === "SERIAL"
            ? "1"
            : "",
        allocationQuantity: "",
        lotNumber: "",
        sectionNumber: "",
        serialNumber: "",
        expirationDate: "",
      });
    },
    [itemsById, lines, updateLine]
  );

  const handleAddLine = () => {
    setLines((prev) => [...prev, createEmptyLine(lineSeed)]);
    setLineSeed((prev) => prev + 1);
  };

  const handleRemoveLine = (index) => {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!transactionTypeCode) {
      setError("Transaction type is required.");
      return;
    }
    if (!reasonCode) {
      setError("Reason code is required.");
      return;
    }
    if (reasonCode === "OTHER" && !reasonNotes.trim()) {
      setError("Reason notes are required when reason code is OTHER.");
      return;
    }
    if (lines.length === 0) {
      setError("Add at least one adjustment line item.");
      return;
    }

    const seenIntakes = new Set();
    const seenAllocations = new Set();
    const linePayloads = [];

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      const lineLabel = `Line #${i + 1}`;
      const item = itemsById[line.itemId];
      if (!item) {
        setError(`${lineLabel}: select an item.`);
        return;
      }

      const trimmedLineNotes = line.notes.trim() || null;

      if (line.mode === "CLOSE_ALLOCATION") {
        if (!line.allocationId) {
          setError(`${lineLabel}: select an open checked-out allocation.`);
          return;
        }
        const allocId = Number(line.allocationId);
        if (seenAllocations.has(allocId)) {
          setError(
            `${lineLabel}: allocation #${allocId} is already included on another line.`
          );
          return;
        }
        seenAllocations.add(allocId);

        const openAllocations = allocationsByItemId[String(item.id)] ?? [];
        const selectedAlloc = openAllocations.find(
          (a) => Number(a.id) === allocId
        );
        if (!selectedAlloc) {
          setError(`${lineLabel}: selected allocation was not found.`);
          return;
        }

        const negQty = -Math.abs(Number(selectedAlloc.consumableQuantity));
        const hasAllocQty =
          selectedAlloc.allocationQuantity != null &&
          Number(selectedAlloc.allocationQuantity) > 0 &&
          selectedAlloc.allocationUnitOfMeasure;

        linePayloads.push({
          itemId: item.id,
          allocationId: allocId,
          adjustmentQty: negQty,
          unitOfMeasure: item.unitOfMeasure,
          allocationAdjustmentQty: hasAllocQty
            ? -Math.abs(Number(selectedAlloc.allocationQuantity))
            : null,
          allocationUnitOfMeasure: hasAllocQty
            ? selectedAlloc.allocationUnitOfMeasure
            : null,
          notes: trimmedLineNotes,
        });
      } else if (line.mode === "NEGATIVE_INTAKE") {
        if (!line.itemIntakeId) {
          setError(`${lineLabel}: select a warehouse intake to decrease.`);
          return;
        }
        const intakeId = Number(line.itemIntakeId);
        if (seenIntakes.has(intakeId)) {
          setError(
            `${lineLabel}: intake #${intakeId} is already included on another line.`
          );
          return;
        }
        seenIntakes.add(intakeId);

        const qty = Number(line.quantity);
        if (!Number.isFinite(qty) || qty <= 0) {
          setError(
            `${lineLabel}: enter a positive quantity to deduct (> 0).`
          );
          return;
        }

        const intakes = intakesByItemId[String(item.id)] ?? [];
        const selectedIntake = intakes.find((it) => Number(it.id) === intakeId);
        const remaining = Number(
          selectedIntake?.remainingConsumableQuantity ??
            selectedIntake?.consumableQuantity ??
            0
        );
        if (selectedIntake && qty > remaining + 1e-9) {
          setError(
            `${lineLabel}: deduction (${qty}) exceeds intake #${intakeId} remaining quantity (${remaining}).`
          );
          return;
        }

        let allocDelta = null;
        let allocUom = null;
        if (String(line.allocationQuantity).trim() !== "") {
          const parsedAllocQty = Number(line.allocationQuantity);
          if (!Number.isFinite(parsedAllocQty) || parsedAllocQty <= 0) {
            setError(
              `${lineLabel}: allocation quantity to deduct must be greater than 0.`
            );
            return;
          }
          allocDelta = -parsedAllocQty;
          allocUom = item.unitOfAllocation;
        }

        linePayloads.push({
          itemId: item.id,
          itemIntakeId: intakeId,
          adjustmentQty: -qty,
          unitOfMeasure: item.unitOfMeasure,
          allocationAdjustmentQty: allocDelta,
          allocationUnitOfMeasure: allocUom,
          notes: trimmedLineNotes,
        });
      } else {
        // POSITIVE
        const qty = Number(line.quantity);
        if (!Number.isFinite(qty) || qty <= 0) {
          setError(`${lineLabel}: increase quantity must be greater than 0.`);
          return;
        }

        const lot = line.lotNumber.trim() || null;
        const serial = line.serialNumber.trim() || null;
        const sectionRaw = String(line.sectionNumber).trim();
        const sectionNum = sectionRaw !== "" ? Number(sectionRaw) : null;
        const expiry = line.expirationDate.trim() || null;

        if (sectionNum !== null && (!Number.isInteger(sectionNum) || sectionNum < 1)) {
          setError(`${lineLabel}: section number must be a positive integer.`);
          return;
        }
        if (sectionNum !== null && !lot) {
          setError(`${lineLabel}: section number requires a lot number.`);
          return;
        }
        if (item.trackedBy === "LOT" && !lot) {
          setError(
            `${lineLabel}: lot-tracked item ${item.itemNumber} requires a lot number.`
          );
          return;
        }
        if (item.trackedBy === "SERIAL") {
          if (!serial) {
            setError(
              `${lineLabel}: serial-tracked item ${item.itemNumber} requires a serial number.`
            );
            return;
          }
          if (qty !== 1) {
            setError(
              `${lineLabel}: positive adjustment for serial-tracked item ${item.itemNumber} must have quantity = 1.`
            );
            return;
          }
        }
        if (item.hasExpiry && !expiry) {
          setError(
            `${lineLabel}: item ${item.itemNumber} requires an expiration date.`
          );
          return;
        }

        let allocDelta = null;
        let allocUom = null;
        if (String(line.allocationQuantity).trim() !== "") {
          const parsedAllocQty = Number(line.allocationQuantity);
          if (!Number.isFinite(parsedAllocQty) || parsedAllocQty <= 0) {
            setError(
              `${lineLabel}: allocation quantity must be greater than 0.`
            );
            return;
          }
          allocDelta = parsedAllocQty;
          allocUom = item.unitOfAllocation;
        }

        linePayloads.push({
          itemId: item.id,
          lotNumber: lot,
          sectionNumber: sectionNum,
          serialNumber: serial,
          expirationDate: expiry,
          adjustmentQty: qty,
          unitOfMeasure: item.unitOfMeasure,
          allocationAdjustmentQty: allocDelta,
          allocationUnitOfMeasure: allocUom,
          notes: trimmedLineNotes,
        });
      }
    }

    const idempotencyKey = createIdempotencyKey();
    console.log("Inventory adjustment idempotency key:", idempotencyKey);

    const payload = {
      transactionTypeCode,
      reasonCode,
      reasonNotes: reasonNotes.trim() || null,
      notes: notes.trim() || null,
      adjustmentDate: adjustmentDate || null,
      idempotencyKey,
      items: linePayloads,
    };

    setIsSaving(true);
    try {
      const response =
        await inventoryAdjustmentService.createInventoryAdjustment(payload);
      if (response?.isError) {
        setError(
          response?.data?.message || "Failed to create inventory adjustment."
        );
        return;
      }
      await onCreated?.(response?.data);
      toggle();
    } catch (err) {
      console.error("Failed to create inventory adjustment:", err);
      setError(getErrorMessage(err, "Failed to create inventory adjustment."));
    } finally {
      setIsSaving(false);
    }
  };

  const txnTypeOptions =
    transactionTypes.length > 0
      ? transactionTypes
      : ALLOWED_ADJUSTMENT_TXN_TYPES.map((code) => ({ code, name: code }));

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventoryAdjustmentCreateModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="inventoryAdjustmentCreateModalTitle">
              {title}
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
            id="inventoryAdjustmentCreateForm"
            onSubmit={handleSubmit}
            className="d-flex flex-column flex-grow-1 overflow-hidden"
          >
            <div
              className="modal-body"
              style={{ overflowY: "auto", maxHeight: "75vh" }}
            >
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label htmlFor="adjTxnType" className="form-label fw-semibold">
                    Transaction Type <span className="text-danger">*</span>
                  </label>
                  <select
                    id="adjTxnType"
                    className="form-select"
                    value={transactionTypeCode}
                    disabled={loadingRefData || isSaving}
                    onChange={(e) => setTransactionTypeCode(e.target.value)}
                    required
                  >
                    {txnTypeOptions.map((type) => (
                      <option key={type.code} value={type.code}>
                        {type.name && type.name !== type.code
                          ? `${type.name} (${type.code})`
                          : type.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="adjReasonCode" className="form-label fw-semibold">
                    Reason Code <span className="text-danger">*</span>
                  </label>
                  <select
                    id="adjReasonCode"
                    className="form-select"
                    value={reasonCode}
                    disabled={loadingRefData || isSaving}
                    onChange={(e) => setReasonCode(e.target.value)}
                    required
                  >
                    <option value="">
                      {loadingRefData
                        ? "Loading reason codes..."
                        : "Select reason code..."}
                    </option>
                    {reasonCodes.map((reason) => (
                      <option key={reason.code} value={reason.code}>
                        {reason.name
                          ? `${reason.name} (${reason.code})`
                          : reason.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="adjDate" className="form-label fw-semibold">
                    Adjustment Date
                  </label>
                  <input
                    id="adjDate"
                    type="date"
                    className="form-control"
                    value={adjustmentDate}
                    disabled={isSaving}
                    onChange={(e) => setAdjustmentDate(e.target.value)}
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="adjReasonNotes" className="form-label fw-semibold">
                    Reason Notes{" "}
                    {reasonCode === "OTHER" && (
                      <span className="text-danger">*</span>
                    )}
                  </label>
                  <textarea
                    id="adjReasonNotes"
                    rows="2"
                    maxLength="1000"
                    className="form-control"
                    value={reasonNotes}
                    disabled={isSaving}
                    required={reasonCode === "OTHER"}
                    onChange={(e) => setReasonNotes(e.target.value)}
                    placeholder={
                      reasonCode === "OTHER"
                        ? "Written explanation is required for OTHER"
                        : "Optional explanation for the adjustment reason..."
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label htmlFor="adjNotes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    id="adjNotes"
                    rows="2"
                    maxLength="2000"
                    className="form-control"
                    value={notes}
                    disabled={isSaving}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional general adjustment notes..."
                  />
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h6 className="mb-0">Adjustment Line Items</h6>
                  <small className="text-muted">
                    Adjustments are created in PENDING_APPROVAL status and apply
                    to inventory once approved by another user.
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={handleAddLine}
                  disabled={isSaving}
                >
                  + Add Line
                </button>
              </div>

              {lines.map((line, index) => {
                const selectedItem = itemsById[line.itemId] || null;
                const itemIntakes = intakesByItemId[line.itemId] ?? [];
                const openAllocations = allocationsByItemId[line.itemId] ?? [];
                const selectedAllocation = openAllocations.find(
                  (a) => String(a.id) === String(line.allocationId)
                );

                return (
                  <div key={line.key} className="card mb-3 border">
                    <div className="card-header d-flex justify-content-between align-items-center py-2">
                      <span className="fw-semibold">Line #{index + 1}</span>
                      {lines.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleRemoveLine(index)}
                          disabled={isSaving}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="card-body">
                      <div className="row g-3">
                        <div className="col-md-4">
                          <label className="form-label">
                            Item <span className="text-danger">*</span>
                          </label>
                          <select
                            className="form-select form-select-sm"
                            value={line.itemId}
                            disabled={loadingRefData || isSaving}
                            onChange={(e) =>
                              handleLineItemChange(index, e.target.value)
                            }
                            required
                          >
                            <option value="">Select item...</option>
                            {items.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.itemNumber} ({item.unitOfMeasure})
                                {item.trackedBy &&
                                item.trackedBy !== "UNTRACKED"
                                  ? ` [${item.trackedBy}]`
                                  : ""}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-md-4">
                          <label className="form-label">
                            Adjustment Action{" "}
                            <span className="text-danger">*</span>
                          </label>
                          <select
                            className="form-select form-select-sm"
                            value={line.mode}
                            disabled={isSaving}
                            onChange={(e) =>
                              handleLineModeChange(index, e.target.value)
                            }
                          >
                            {ADJUSTMENT_MODES.map((m) => (
                              <option key={m.value} value={m.value}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {line.mode === "NEGATIVE_INTAKE" && (
                          <>
                            <div className="col-md-4">
                              <label className="form-label">
                                Source Intake{" "}
                                <span className="text-danger">*</span>
                              </label>
                              <select
                                className="form-select form-select-sm"
                                value={line.itemIntakeId}
                                disabled={!selectedItem || isSaving}
                                onChange={(e) =>
                                  updateLine(index, {
                                    itemIntakeId: e.target.value,
                                  })
                                }
                                required
                              >
                                <option value="">
                                  {!selectedItem
                                    ? "Select an item first"
                                    : itemIntakes.length === 0
                                      ? "No available intakes"
                                      : "Select intake..."}
                                </option>
                                {itemIntakes.map((intake) => (
                                  <option key={intake.id} value={intake.id}>
                                    {formatIntakeOption(intake)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="col-md-4">
                              <label className="form-label">
                                Quantity to Deduct{" "}
                                <span className="text-danger">*</span>
                              </label>
                              <div className="input-group input-group-sm">
                                <span className="input-group-text">-</span>
                                <input
                                  type="number"
                                  step="any"
                                  min="0.000001"
                                  className="form-control"
                                  value={line.quantity}
                                  disabled={!selectedItem || isSaving}
                                  onChange={(e) =>
                                    updateLine(index, {
                                      quantity: e.target.value,
                                    })
                                  }
                                  placeholder="Amount to remove"
                                  required
                                />
                                <span className="input-group-text">
                                  {selectedItem?.unitOfMeasure || "UOM"}
                                </span>
                              </div>
                            </div>

                            {selectedItem?.unitOfAllocation && (
                              <div className="col-md-4">
                                <label className="form-label">
                                  Allocation Qty to Deduct{" "}
                                  <span className="text-muted">(optional)</span>
                                </label>
                                <div className="input-group input-group-sm">
                                  <span className="input-group-text">-</span>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0.000001"
                                    className="form-control"
                                    value={line.allocationQuantity}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      updateLine(index, {
                                        allocationQuantity: e.target.value,
                                      })
                                    }
                                    placeholder="Proportional if blank"
                                  />
                                  <span className="input-group-text">
                                    {selectedItem.unitOfAllocation}
                                  </span>
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {line.mode === "CLOSE_ALLOCATION" && (
                          <>
                            <div className="col-md-4">
                              <label className="form-label">
                                Open Checked-Out Allocation{" "}
                                <span className="text-danger">*</span>
                              </label>
                              <select
                                className="form-select form-select-sm"
                                value={line.allocationId}
                                disabled={!selectedItem || isSaving}
                                onChange={(e) =>
                                  updateLine(index, {
                                    allocationId: e.target.value,
                                  })
                                }
                                required
                              >
                                <option value="">
                                  {!selectedItem
                                    ? "Select an item first"
                                    : openAllocations.length === 0
                                      ? "No open checked-out allocations"
                                      : "Select open allocation..."}
                                </option>
                                {openAllocations.map((alloc) => (
                                  <option key={alloc.id} value={alloc.id}>
                                    {formatAllocationOption(alloc)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="col-md-4">
                              <label className="form-label">
                                Adjustment Qty (Auto)
                              </label>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                value={
                                  selectedAllocation
                                    ? `-${selectedAllocation.consumableQuantity} ${selectedItem?.unitOfMeasure ?? ""}`
                                    : "—"
                                }
                                readOnly
                                disabled
                              />
                            </div>
                          </>
                        )}

                        {line.mode === "POSITIVE" && (
                          <>
                            <div className="col-md-4">
                              <label className="form-label">
                                Quantity to Add{" "}
                                <span className="text-danger">*</span>
                              </label>
                              <div className="input-group input-group-sm">
                                <span className="input-group-text">+</span>
                                <input
                                  type="number"
                                  step={
                                    selectedItem?.trackedBy === "SERIAL"
                                      ? "1"
                                      : "any"
                                  }
                                  min="0.000001"
                                  className="form-control"
                                  value={line.quantity}
                                  disabled={
                                    !selectedItem ||
                                    selectedItem?.trackedBy === "SERIAL" ||
                                    isSaving
                                  }
                                  onChange={(e) =>
                                    updateLine(index, {
                                      quantity: e.target.value,
                                    })
                                  }
                                  placeholder="Amount to add"
                                  required
                                />
                                <span className="input-group-text">
                                  {selectedItem?.unitOfMeasure || "UOM"}
                                </span>
                              </div>
                            </div>

                            {selectedItem?.unitOfAllocation && (
                              <div className="col-md-4">
                                <label className="form-label">
                                  Allocation Qty{" "}
                                  <span className="text-muted">(optional)</span>
                                </label>
                                <div className="input-group input-group-sm">
                                  <span className="input-group-text">+</span>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0.000001"
                                    className="form-control"
                                    value={line.allocationQuantity}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      updateLine(index, {
                                        allocationQuantity: e.target.value,
                                      })
                                    }
                                    placeholder="Optional"
                                  />
                                  <span className="input-group-text">
                                    {selectedItem.unitOfAllocation}
                                  </span>
                                </div>
                              </div>
                            )}

                            {selectedItem?.trackedBy === "LOT" && (
                              <>
                                <div className="col-md-4">
                                  <label className="form-label">
                                    Lot Number{" "}
                                    <span className="text-danger">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    value={line.lotNumber}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      updateLine(index, {
                                        lotNumber: e.target.value,
                                      })
                                    }
                                    required
                                  />
                                </div>
                                <div className="col-md-4">
                                  <label className="form-label">
                                    Section #{" "}
                                    <span className="text-muted">(optional)</span>
                                  </label>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    className="form-control form-control-sm"
                                    value={line.sectionNumber}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      updateLine(index, {
                                        sectionNumber: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                              </>
                            )}

                            {selectedItem?.trackedBy === "SERIAL" && (
                              <div className="col-md-4">
                                <label className="form-label">
                                  Serial Number{" "}
                                  <span className="text-danger">*</span>
                                </label>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={line.serialNumber}
                                  disabled={isSaving}
                                  onChange={(e) =>
                                    updateLine(index, {
                                      serialNumber: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                            )}

                            {selectedItem?.hasExpiry && (
                              <div className="col-md-4">
                                <label className="form-label">
                                  Expiration Date{" "}
                                  <span className="text-danger">*</span>
                                </label>
                                <input
                                  type="date"
                                  className="form-control form-control-sm"
                                  value={line.expirationDate}
                                  disabled={isSaving}
                                  onChange={(e) =>
                                    updateLine(index, {
                                      expirationDate: e.target.value,
                                    })
                                  }
                                  required
                                />
                              </div>
                            )}
                          </>
                        )}

                        <div className="col-md-12">
                          <label className="form-label">Line Notes</label>
                          <input
                            type="text"
                            maxLength="1000"
                            className="form-control form-control-sm"
                            value={line.notes}
                            disabled={isSaving}
                            onChange={(e) =>
                              updateLine(index, { notes: e.target.value })
                            }
                            placeholder="Optional notes for this line..."
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                disabled={isSaving || loadingRefData}
              >
                {isSaving ? "Submitting..." : "Create Adjustment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const InventoryAdjustmentCreateModal = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <InventoryAdjustmentCreateModalContent {...props} />;
};

export default InventoryAdjustmentCreateModal;
