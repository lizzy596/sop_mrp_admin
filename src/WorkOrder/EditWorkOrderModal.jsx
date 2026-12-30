import React, { useEffect, useMemo, useState } from "react";
import itemIntakeService from "../ItemIntake/itemIntake.service";

const WORK_ORDER_STATUSES = [
  "RELEASED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const WORK_ORDER_TYPES = ["BUILD", "REWORK", "KITTING", "REPAIR"];

const WORK_ORDER_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const UNIT_OF_MEASURE_OPTIONS = [
  "EA",
  "PCS",
  "SET",
  "BOX",
  "CASE",
  "PACK",
  "ROLL",
  "TUBE",
  "KG",
  "G",
  "LB",
  "OZ",
  "L",
  "ML",
  "M",
  "CM",
  "FT",
  "IN",
];

const hasValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

const toDateInputValue = (value) => {
  if (!value) return "";

  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(String(value).trim());
  if (isoMatch) return isoMatch[1];

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )}`;
};

const toIsoDateString = (dateValue) => {
  if (!dateValue) return null;
  const trimmed = String(dateValue).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
};

const extractList = (source, keys = []) => {
  const listKeys = [...new Set([...keys, "results", "content", "items", "data"])];
  for (const candidate of [source, source?.data]) {
    if (Array.isArray(candidate)) return candidate;
    for (const key of listKeys) {
      if (Array.isArray(candidate?.[key])) return candidate[key];
      if (Array.isArray(candidate?.[key]?.results)) {
        return candidate[key].results;
      }
      if (Array.isArray(candidate?.[key]?.content)) {
        return candidate[key].content;
      }
    }
  }
  return [];
};

const getWorkOrderReconciliations = (data) => {
  const workOrder = data?.workOrder ?? data ?? {};
  return Array.isArray(data?.reconciliations)
    ? data.reconciliations
    : Array.isArray(workOrder?.reconciliations)
      ? workOrder.reconciliations
      : [];
};

const getAvailableTrackingOptions = (intakes, trackedBy) => {
  if (trackedBy === "LOT") {
    const quantitiesByLot = new Map();
    for (const intake of intakes) {
      const lotNumber = String(intake?.lotNumber ?? "").trim();
      if (!lotNumber) continue;
      const quantity = Number(intake?.consumableQuantity ?? 0);
      quantitiesByLot.set(lotNumber, (quantitiesByLot.get(lotNumber) ?? 0) + quantity);
    }
    return Array.from(quantitiesByLot, ([lotNumber, quantity]) => ({
      value: lotNumber,
      label: `${lotNumber} (${quantity} available)`,
    }));
  }

  return intakes
    .filter((intake) => intake?.serialNumber)
    .map((intake) => ({
      value: intake.serialNumber,
      label: `${intake.serialNumber}${
        intake.expirationDate ? ` (expires ${intake.expirationDate})` : ""
      }`,
    }));
};

const normalizeTrackingList = (list, fallbackString) => {
  if (Array.isArray(list) && list.length > 0) {
    return list
      .map((value) => String(value ?? "").trim())
      .filter((value) => value.length > 0);
  }
  if (hasValue(fallbackString)) {
    return String(fallbackString)
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  }
  return [];
};

const getAdditionalTrackedQuantity = (rec) => {
  if (
    !["LOT", "SERIAL"].includes(rec?.trackedBy) ||
    rec?.consumptionMode === "ALLOCATION_ONLY"
  ) {
    return 0;
  }

  const baselineDeducted = Number(rec?.deductedQuantity ?? 0);
  if (!Number.isFinite(baselineDeducted) || baselineDeducted <= 0) {
    return 0;
  }

  const rawQty = String(rec?.actualQuantityUsed ?? "").trim();
  const effectiveQty =
    rawQty !== ""
      ? Number(rawQty)
      : hasValue(rec?.expectedQuantity)
        ? Number(rec.expectedQuantity)
        : NaN;

  if (Number.isNaN(effectiveQty) || effectiveQty <= baselineDeducted) {
    return 0;
  }

  return Number((effectiveQty - baselineDeducted).toFixed(4));
};

const getSelectedLotsAvailableQty = (intakes, selectedLots) => {
  const lotSet = new Set(selectedLots);
  return intakes.reduce((sum, intake) => {
    const lot = String(intake?.lotNumber ?? "").trim();
    if (!lot || !lotSet.has(lot)) return sum;
    return sum + Number(intake?.consumableQuantity ?? 0);
  }, 0);
};

const normalizeStatus = (rawStatus) => {
  const upper = String(rawStatus || "").toUpperCase();
  return WORK_ORDER_STATUSES.includes(upper) ? upper : "RELEASED";
};

const formatQuantity = (value) => {
  if (!hasValue(value)) return "—";
  return value;
};

const buildInitialState = (data) => {
  const workOrder = data?.workOrder ?? data ?? {};
  const rawReconciliations = getWorkOrderReconciliations(data);

  return {
    workOrderType: workOrder?.workOrderType ?? "BUILD",
    priority: workOrder?.priority ?? "NORMAL",
    assignedTo: hasValue(workOrder?.assignedTo)
      ? String(workOrder.assignedTo)
      : "",
    quantity: hasValue(workOrder?.quantity) ? String(workOrder.quantity) : "1",
    completedQuantity: hasValue(workOrder?.completedQuantity)
      ? String(workOrder.completedQuantity)
      : "0",
    dueBy: toDateInputValue(workOrder?.dueBy),
    status: normalizeStatus(workOrder?.status),
    notes: workOrder?.notes ?? "",
    reconciliations: rawReconciliations.map((rec, index) => {
      const initialQty = hasValue(rec?.actualQuantityUsed)
        ? rec.actualQuantityUsed
        : hasValue(rec?.expectedQuantity)
          ? rec.expectedQuantity
          : "";

      return {
        key:
          rec?.id != null
            ? `id-${rec.id}`
            : `comp-${rec?.componentItemId ?? index}`,
        reconciliationId: rec?.id ?? null,
        componentItemId: rec?.componentItemId ?? null,
        componentItemNumber: rec?.componentItemNumber ?? "—",
        trackedBy: String(rec?.trackedBy ?? "UNTRACKED").toUpperCase(),
        consumptionMode: String(
          rec?.consumptionMode ?? "WORK_ORDER_DEDUCTED"
        ).toUpperCase(),
        requireUserSpecifiedTracking: Boolean(rec?.requireUserSpecifiedTracking),
        deductedQuantity: hasValue(rec?.deductedQuantity)
          ? Number(rec.deductedQuantity)
          : 0,
        lotNumbers: normalizeTrackingList(rec?.lotNumbers, rec?.lotNumber),
        serialNumbers: normalizeTrackingList(
          rec?.serialNumbers,
          rec?.serialNumber
        ),
        componentUom: rec?.componentUom ?? "EA",
        expectedQuantity: rec?.expectedQuantity,
        actualQuantityUsed: initialQty !== "" ? String(initialQty) : "",
        notes: rec?.notes ?? "",
      };
    }),
  };
};

const EditWorkOrderModal = ({
  isOpen,
  toggle,
  data,
  users = [],
  title = "Edit Work Order",
  onSubmit,
  handleSubmit,
  onUpdated,
}) => {
  const workOrder = data?.workOrder ?? data ?? {};
  const sourceReconciliations = useMemo(
    () => getWorkOrderReconciliations(data),
    [data]
  );
  const trackingNumbers = Array.isArray(data?.trackingNumbers)
    ? data.trackingNumbers
    : [];

  const userOptions = useMemo(() => {
    const rawUsers = [
      ...extractList(users, ["users", "data"]),
      ...extractList(data, ["users"]),
    ];

    const dedupedById = new Map();
    for (const user of rawUsers) {
      if (user?.id == null) continue;
      dedupedById.set(user.id, user);
    }
    return Array.from(dedupedById.values());
  }, [users, data]);

  const [form, setForm] = useState(() => buildInitialState(data));
  const [showMaterials, setShowMaterials] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [trackingOptionsByItemId, setTrackingOptionsByItemId] = useState({});
  const [trackingSelections, setTrackingSelections] = useState({});
  const [additionalTrackingSelections, setAdditionalTrackingSelections] =
    useState({});
  const [isLoadingTrackingOptions, setIsLoadingTrackingOptions] = useState(false);
  const [trackingLoadError, setTrackingLoadError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(data));
      setShowMaterials(true);
      setError(null);
      setTrackingOptionsByItemId({});
      setTrackingSelections({});
      setAdditionalTrackingSelections({});
      setTrackingLoadError("");
    }
  }, [isOpen, data]);

  const normalizedWorkOrderStatus = normalizeStatus(workOrder.status);
  const normalizedFormStatus = normalizeStatus(form.status);
  const isStartingReleasedOrder =
    isOpen &&
    normalizedWorkOrderStatus === "RELEASED" &&
    normalizedFormStatus === "IN_PROGRESS";
  const isAdditionalTrackingActive =
    isOpen &&
    (normalizedWorkOrderStatus === "IN_PROGRESS" ||
      normalizedWorkOrderStatus === "ON_HOLD") &&
    normalizedFormStatus !== "CANCELLED";

  const trackingRowsToLoad = useMemo(() => {
    const byItemId = new Map();

    if (isStartingReleasedOrder) {
      for (const rec of sourceReconciliations) {
        if (
          rec?.requireUserSpecifiedTracking &&
          ["LOT", "SERIAL"].includes(
            String(rec?.trackedBy ?? "").toUpperCase()
          ) &&
          String(rec?.consumptionMode ?? "").toUpperCase() !==
            "ALLOCATION_ONLY" &&
          rec?.componentItemId != null
        ) {
          byItemId.set(String(rec.componentItemId), {
            componentItemId: rec.componentItemId,
            componentItemNumber: rec.componentItemNumber,
          });
        }
      }
    }

    if (isAdditionalTrackingActive) {
      for (const rec of form.reconciliations) {
        if (
          getAdditionalTrackedQuantity(rec) > 0 &&
          rec?.componentItemId != null
        ) {
          byItemId.set(String(rec.componentItemId), {
            componentItemId: rec.componentItemId,
            componentItemNumber: rec.componentItemNumber,
          });
        }
      }
    }

    return Array.from(byItemId.values());
  }, [
    isStartingReleasedOrder,
    isAdditionalTrackingActive,
    sourceReconciliations,
    form.reconciliations,
  ]);

  const trackingRowsKey = useMemo(
    () =>
      trackingRowsToLoad
        .map((row) => `${row.componentItemId}:${row.componentItemNumber ?? ""}`)
        .sort()
        .join("|"),
    [trackingRowsToLoad]
  );

  useEffect(() => {
    if (!isStartingReleasedOrder) {
      setTrackingSelections({});
    }
  }, [isStartingReleasedOrder]);

  useEffect(() => {
    if (!isAdditionalTrackingActive) {
      setAdditionalTrackingSelections({});
    }
  }, [isAdditionalTrackingActive]);

  useEffect(() => {
    if (!isOpen || trackingRowsToLoad.length === 0) {
      setIsLoadingTrackingOptions(false);
      setTrackingLoadError("");
      return undefined;
    }

    const missingRows = trackingRowsToLoad.filter(
      (row) => trackingOptionsByItemId[String(row.componentItemId)] === undefined
    );
    if (missingRows.length === 0) {
      return undefined;
    }

    let active = true;
    const loadTrackingOptions = async () => {
      setIsLoadingTrackingOptions(true);
      setTrackingLoadError("");
      try {
        const results = await Promise.all(
          missingRows.map(async (rec) => {
            if (!rec?.componentItemNumber || rec?.componentItemId == null) {
              throw new Error(
                "A tracked BOM component is missing its item details."
              );
            }
            const response = await itemIntakeService.getItemIntakes(
              rec.componentItemNumber,
              "AVAILABLE"
            );
            if (response?.isError) {
              throw new Error(
                response?.data?.message ||
                  "Failed to load available item intakes."
              );
            }
            const intakes = extractList(response).filter(
              (intake) => Number(intake?.consumableQuantity) > 0
            );
            return [String(rec.componentItemId), intakes];
          })
        );
        if (active) {
          setTrackingOptionsByItemId((previous) => ({
            ...previous,
            ...Object.fromEntries(results),
          }));
        }
      } catch (loadError) {
        console.error(
          "Failed to load available work order tracking numbers:",
          loadError
        );
        if (active) {
          setTrackingLoadError(
            loadError?.response?.data?.message ||
              loadError?.message ||
              "Failed to load available item intakes."
          );
        }
      } finally {
        if (active) setIsLoadingTrackingOptions(false);
      }
    };

    loadTrackingOptions();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, trackingRowsKey]);

  // Prevent background page scrolling while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleReconciliationChange = (index, field, value) => {
    const currentRow = form.reconciliations[index];
    if (field === "actualQuantityUsed" && currentRow?.componentItemId != null) {
      const updatedRow = { ...currentRow, [field]: value };
      if (getAdditionalTrackedQuantity(updatedRow) <= 0) {
        setAdditionalTrackingSelections((previous) => {
          const key = String(currentRow.componentItemId);
          if (!(key in previous)) return previous;
          const next = { ...previous };
          delete next[key];
          return next;
        });
      }
    }

    setForm((prev) => {
      const nextReconciliations = prev.reconciliations.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, reconciliations: nextReconciliations };
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const parsedQuantity = Number(form.quantity);
    if (!parsedQuantity || !Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    const parsedCompleted = Number(form.completedQuantity);
    if (Number.isNaN(parsedCompleted) || parsedCompleted < 0) {
      setError("Completed quantity cannot be negative.");
      return;
    }

    if (
      normalizeStatus(form.status) === "COMPLETED" &&
      (!hasValue(form.completedQuantity) || parsedCompleted <= 0)
    ) {
      setError("Enter a completed quantity greater than 0 to complete this work order.");
      return;
    }

    const startingReleasedOrder =
      normalizeStatus(workOrder.status) === "RELEASED" &&
      normalizeStatus(form.status) === "IN_PROGRESS";
    const additionalTrackingEnabled =
      (normalizeStatus(workOrder.status) === "IN_PROGRESS" ||
        normalizeStatus(workOrder.status) === "ON_HOLD") &&
      normalizeStatus(form.status) !== "CANCELLED";

    const componentIntakeSelections = {};
    if (startingReleasedOrder) {
      if (isLoadingTrackingOptions || trackingLoadError) {
        setError(
          trackingLoadError ||
            "Wait for available lot or serial numbers to finish loading."
        );
        return;
      }

      for (const rec of form.reconciliations) {
        if (
          !rec.requireUserSpecifiedTracking ||
          !["LOT", "SERIAL"].includes(rec.trackedBy) ||
          rec.consumptionMode === "ALLOCATION_ONLY"
        ) {
          continue;
        }

        const selection = trackingSelections[String(rec.componentItemId)] ?? [];
        if (rec.trackedBy === "LOT" && selection.length === 0) {
          setError(`Select one or more available lots for ${rec.componentItemNumber}.`);
          return;
        }
        if (rec.trackedBy === "SERIAL") {
          const expectedSerialCount = Number(rec.expectedQuantity);
          if (
            !Number.isInteger(expectedSerialCount) ||
            expectedSerialCount <= 0 ||
            selection.length !== expectedSerialCount
          ) {
            setError(
              `Select exactly ${rec.expectedQuantity} available serial numbers for ${rec.componentItemNumber}.`
            );
            return;
          }
        }

        componentIntakeSelections[rec.componentItemId] = {
          lotNumbers: rec.trackedBy === "LOT" ? selection : [],
          serialNumbers: rec.trackedBy === "SERIAL" ? selection : [],
        };
      }
    }

    const hasAdditionalTrackedRows =
      additionalTrackingEnabled &&
      form.reconciliations.some((rec) => getAdditionalTrackedQuantity(rec) > 0);
    if (hasAdditionalTrackedRows && (isLoadingTrackingOptions || trackingLoadError)) {
      setError(
        trackingLoadError ||
          "Wait for available lot or serial numbers to finish loading."
      );
      return;
    }

    const assignedTo = form.assignedTo === "" ? null : Number(form.assignedTo);
    const trimmedNotes = form.notes.trim();

    const reconciliationUpdates = [];
    for (const rec of form.reconciliations) {
      const rawQty = String(rec.actualQuantityUsed ?? "").trim();
      const effectiveQtyStr =
        rawQty !== ""
          ? rawQty
          : hasValue(rec.expectedQuantity)
            ? String(rec.expectedQuantity).trim()
            : "";

      if (effectiveQtyStr === "") {
        setError(`Quantity used is required for ${rec.componentItemNumber}.`);
        return;
      }

      const numQty = Number(effectiveQtyStr);
      if (Number.isNaN(numQty) || numQty < 0) {
        setError(
          `Actual quantity used for ${rec.componentItemNumber} must be 0 or greater.`
        );
        return;
      }

      const additionalQty = additionalTrackingEnabled
        ? getAdditionalTrackedQuantity(rec)
        : 0;
      const additionalSelection =
        additionalTrackingSelections[String(rec.componentItemId)] ?? [];

      if (additionalQty > 0) {
        if (rec.trackedBy === "SERIAL") {
          if (!Number.isInteger(additionalQty) || additionalQty <= 0) {
            setError(
              `Serial-tracked item ${rec.componentItemNumber} requires a whole-number quantity used.`
            );
            return;
          }
          if (
            (rec.requireUserSpecifiedTracking || additionalSelection.length > 0) &&
            additionalSelection.length !== additionalQty
          ) {
            setError(
              `Select exactly ${additionalQty} additional available serial number(s) for ${rec.componentItemNumber}.`
            );
            return;
          }
        } else if (rec.trackedBy === "LOT") {
          if (
            rec.requireUserSpecifiedTracking &&
            additionalSelection.length === 0
          ) {
            setError(
              `Select one or more available lots for the additional ${additionalQty} ${rec.componentUom} of ${rec.componentItemNumber}.`
            );
            return;
          }
          if (additionalSelection.length > 0) {
            const intakes =
              trackingOptionsByItemId[String(rec.componentItemId)] ?? [];
            const availableQty = getSelectedLotsAvailableQty(
              intakes,
              additionalSelection
            );
            if (availableQty + 1e-9 < additionalQty) {
              setError(
                `Selected lot(s) for ${rec.componentItemNumber} only have ${availableQty} available; need ${additionalQty} more.`
              );
              return;
            }
          }
        }
      }

      const trimmedRecNotes = String(rec.notes ?? "").trim();

      reconciliationUpdates.push({
        reconciliationId: rec.reconciliationId,
        componentItemId: rec.componentItemId,
        componentUom: rec.componentUom || "EA",
        actualQuantityUsed: numQty,
        notes: trimmedRecNotes.length > 0 ? trimmedRecNotes : null,
        ...(additionalQty > 0 && additionalSelection.length > 0
          ? {
              additionalLotNumbers:
                rec.trackedBy === "LOT" ? additionalSelection : [],
              additionalSerialNumbers:
                rec.trackedBy === "SERIAL" ? additionalSelection : [],
            }
          : {}),
      });
    }

    const payload = {
      workOrderType: form.workOrderType || "BUILD",
      priority: form.priority || "NORMAL",
      assignedTo,
      quantity: parsedQuantity,
      completedQuantity: parsedCompleted,
      status: normalizeStatus(form.status),
      dueBy: toIsoDateString(form.dueBy),
      notes: trimmedNotes.length > 0 ? trimmedNotes : null,
      reconciliations: reconciliationUpdates,
      ...(startingReleasedOrder ? { componentIntakeSelections } : {}),
    };

    const submitHandler = onSubmit || handleSubmit;
    if (!submitHandler) {
      toggle?.();
      return;
    }

    try {
      setSubmitting(true);
      const updated = await submitHandler(workOrder?.id, payload);
      onUpdated?.(updated);
      toggle?.();
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to update work order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
      style={{
        display: "block",
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        overflowY: "auto",
      }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable my-3 my-sm-4">
        <div
          className="modal-content d-flex flex-column"
          style={{ maxHeight: "calc(100vh - 2rem)" }}
        >
          <div className="modal-header flex-shrink-0">
            <h5 className="modal-title">
              {title}
              {workOrder?.workOrderNumber ? `: ${workOrder.workOrderNumber}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
              disabled={submitting}
            />
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="d-flex flex-column flex-grow-1 overflow-hidden"
          >
            <div
              className="modal-body flex-grow-1"
              style={{
                overflowY: "auto",
                WebkitOverflowScrolling: "touch",
              }}
            >
              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}
              {trackingLoadError && (
                <div className="alert alert-danger py-2" role="alert">
                  {trackingLoadError}
                </div>
              )}

              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label fw-semibold">Work Order #</label>
                  <input
                    type="text"
                    className="form-control"
                    value={workOrder?.workOrderNumber ?? "—"}
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label fw-semibold">Target Item</label>
                  <input
                    type="text"
                    className="form-control"
                    value={
                      workOrder?.targetItemNumber ??
                      (workOrder?.targetItemId != null
                        ? `Item #${workOrder.targetItemId}`
                        : "—")
                    }
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-4">
                  <label htmlFor="workOrderType" className="form-label fw-semibold">
                    Work Order Type
                  </label>
                  <select
                    className="form-select"
                    id="workOrderType"
                    name="workOrderType"
                    value={form.workOrderType}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="status" className="form-label fw-semibold">
                    Status
                  </label>
                  <select
                    className="form-select"
                    id="status"
                    name="status"
                    value={form.status}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="priority" className="form-label fw-semibold">
                    Priority
                  </label>
                  <select
                    className="form-select"
                    id="priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleFieldChange}
                  >
                    {WORK_ORDER_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="assignedTo" className="form-label fw-semibold">
                    Assigned To
                  </label>
                  <select
                    className="form-select"
                    id="assignedTo"
                    name="assignedTo"
                    value={form.assignedTo}
                    onChange={handleFieldChange}
                  >
                    <option value="">Unassigned</option>
                    {userOptions.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label htmlFor="quantity" className="form-label fw-semibold">
                    Target Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    id="quantity"
                    name="quantity"
                    value={form.quantity}
                    onChange={handleFieldChange}
                    required
                  />
                </div>

                <div className="col-md-4">
                  <label
                    htmlFor="completedQuantity"
                    className="form-label fw-semibold"
                  >
                    Completed Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    id="completedQuantity"
                    name="completedQuantity"
                    value={form.completedQuantity}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="col-md-12">
                  <label htmlFor="dueBy" className="form-label fw-semibold">
                    Due By
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="dueBy"
                    name="dueBy"
                    value={form.dueBy}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="col-12">
                  <label htmlFor="notes" className="form-label fw-semibold">
                    Notes
                  </label>
                  <textarea
                    className="form-control"
                    id="notes"
                    name="notes"
                    rows="2"
                    value={form.notes}
                    onChange={handleFieldChange}
                    placeholder="Optional work order notes..."
                  />
                </div>
              </div>

              {trackingNumbers.length > 0 && (
                <section className="mb-4" aria-label="Product tracking numbers">
                  <h6>Product Lot / Serial Numbers</h6>
                  <p className="text-muted">
                    Use these assigned identifiers to label the finished product.
                  </p>
                  <ul className="list-group">
                    {trackingNumbers.map((tracking, index) => (
                      <li
                        className="list-group-item d-flex justify-content-between"
                        key={`${tracking.trackingType}-${tracking.sequenceNumber ?? index}`}
                      >
                        <span>{tracking.trackingType}</span>
                        <strong>{tracking.trackingNumber}</strong>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="d-flex align-items-center justify-content-between mt-4 mb-3">
                <div>
                  <h6 className="mb-0">Work Order Reconciliations (Materials)</h6>
                  <small className="text-muted">
                    Unspecified components are issued FIFO, or FEFO when expiration dates apply.
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setShowMaterials((prev) => !prev)}
                >
                  {showMaterials ? "Hide Materials" : "See Materials"}
                </button>
              </div>

              {showMaterials && (
                <>
                  {form.reconciliations.length > 0 ? (
                    <div className="table-responsive">
                      <table className="table table-sm table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Component Item</th>
                            <th style={{ width: "110px" }}>UOM</th>
                            <th>Qty Needed</th>
                            <th>Lot / Serial Selection</th>
                            <th style={{ width: "150px" }}>Qty Used</th>
                            <th>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {form.reconciliations.map((rec, index) => {
                            const requiresSelection =
                              rec.requireUserSpecifiedTracking &&
                              ["LOT", "SERIAL"].includes(rec.trackedBy) &&
                              rec.consumptionMode !== "ALLOCATION_ONLY";
                            const trackingOptions = getAvailableTrackingOptions(
                              trackingOptionsByItemId[String(rec.componentItemId)] ?? [],
                              rec.trackedBy
                            );
                            const additionalQty = isAdditionalTrackingActive
                              ? getAdditionalTrackedQuantity(rec)
                              : 0;
                            const recordedNumbers =
                              rec.trackedBy === "SERIAL"
                                ? rec.serialNumbers
                                : rec.lotNumbers;

                            return (
                            <tr key={rec.key}>
                              <td className="fw-medium">
                                {rec.componentItemNumber}
                              </td>
                              <td>
                                <select
                                  className="form-select form-select-sm"
                                  value={rec.componentUom}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "componentUom",
                                      e.target.value
                                    )
                                  }
                                >
                                  {UNIT_OF_MEASURE_OPTIONS.map((uom) => (
                                    <option key={uom} value={uom}>
                                      {uom}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>{formatQuantity(rec.expectedQuantity)}</td>
                              <td>
                                {requiresSelection && isStartingReleasedOrder ? (
                                  <>
                                    <select
                                      className="form-select form-select-sm"
                                      multiple
                                      aria-label={`${rec.componentItemNumber} available ${rec.trackedBy.toLowerCase()} numbers`}
                                      value={
                                        trackingSelections[String(rec.componentItemId)] ?? []
                                      }
                                      onChange={(event) =>
                                        setTrackingSelections((previous) => ({
                                          ...previous,
                                          [String(rec.componentItemId)]: Array.from(
                                            event.target.selectedOptions,
                                            (option) => option.value
                                          ),
                                        }))
                                      }
                                      disabled={
                                        isLoadingTrackingOptions ||
                                        Boolean(trackingLoadError) ||
                                        trackingOptions.length === 0
                                      }
                                    >
                                      {trackingOptions.length === 0 && (
                                        <option value="" disabled>
                                          {isLoadingTrackingOptions
                                            ? "Loading available numbers..."
                                            : "No available numbers"}
                                        </option>
                                      )}
                                      {trackingOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                          {option.label}
                                        </option>
                                      ))}
                                    </select>
                                    <small className="text-muted">
                                      {rec.trackedBy === "SERIAL"
                                        ? `Select exactly ${rec.expectedQuantity} serial number(s).`
                                        : "Select one or more lots to issue from."}
                                    </small>
                                  </>
                                ) : (
                                  <>
                                    {recordedNumbers.length > 0 && (
                                      <div className={additionalQty > 0 ? "mb-2" : ""}>
                                        <small className="text-muted d-block">
                                          Recorded{" "}
                                          {rec.trackedBy === "SERIAL"
                                            ? "serial(s)"
                                            : "lot(s)"}
                                          :
                                        </small>
                                        <div className="d-flex flex-wrap gap-1 mt-1">
                                          {recordedNumbers.map((num) => (
                                            <span
                                              key={num}
                                              className="badge bg-light text-dark border"
                                            >
                                              {num}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {additionalQty > 0 ? (
                                      <div>
                                        <select
                                          className="form-select form-select-sm"
                                          multiple
                                          aria-label={`${rec.componentItemNumber} additional ${rec.trackedBy.toLowerCase()} numbers`}
                                          value={
                                            additionalTrackingSelections[
                                              String(rec.componentItemId)
                                            ] ?? []
                                          }
                                          onChange={(event) =>
                                            setAdditionalTrackingSelections(
                                              (previous) => ({
                                                ...previous,
                                                [String(rec.componentItemId)]:
                                                  Array.from(
                                                    event.target.selectedOptions,
                                                    (option) => option.value
                                                  ),
                                              })
                                            )
                                          }
                                          disabled={
                                            isLoadingTrackingOptions ||
                                            Boolean(trackingLoadError) ||
                                            trackingOptions.length === 0
                                          }
                                        >
                                          {trackingOptions.length === 0 && (
                                            <option value="" disabled>
                                              {isLoadingTrackingOptions
                                                ? "Loading available numbers..."
                                                : "No available numbers"}
                                            </option>
                                          )}
                                          {trackingOptions.map((option) => (
                                            <option
                                              key={option.value}
                                              value={option.value}
                                            >
                                              {option.label}
                                            </option>
                                          ))}
                                        </select>
                                        <small
                                          className={
                                            rec.trackedBy === "SERIAL" &&
                                            !Number.isInteger(additionalQty)
                                              ? "text-danger"
                                              : "text-muted"
                                          }
                                        >
                                          {rec.trackedBy === "SERIAL"
                                            ? !Number.isInteger(additionalQty)
                                              ? "Serial-tracked items require a whole-number quantity."
                                              : `Select ${additionalQty} additional serial number(s) to consume${
                                                  rec.requireUserSpecifiedTracking
                                                    ? "."
                                                    : " (optional; FIFO/FEFO if blank)."
                                                }`
                                            : `Select lot(s) for +${additionalQty} ${rec.componentUom} to consume${
                                                rec.requireUserSpecifiedTracking
                                                  ? "."
                                                  : " (optional; FIFO/FEFO if blank)."
                                              }`}
                                        </small>
                                      </div>
                                    ) : recordedNumbers.length === 0 ? (
                                      requiresSelection ? (
                                        <span className="text-muted">
                                          Required when starting work
                                        </span>
                                      ) : (
                                        "Automatic FIFO / FEFO"
                                      )
                                    ) : null}
                                  </>
                                )}
                              </td>
                              <td>
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  className="form-control form-control-sm"
                                  value={rec.actualQuantityUsed}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "actualQuantityUsed",
                                      e.target.value
                                    )
                                  }
                                  placeholder={
                                    hasValue(rec.expectedQuantity)
                                      ? String(rec.expectedQuantity)
                                      : "0"
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={rec.notes}
                                  onChange={(e) =>
                                    handleReconciliationChange(
                                      index,
                                      "notes",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Notes..."
                                />
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-muted mb-0">
                      No reconciliation materials found for this work order.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="modal-footer flex-shrink-0">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditWorkOrderModal;