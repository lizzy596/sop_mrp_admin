import { useEffect, useMemo, useState } from "react";
import allocationService from "../Allocations/allocation.service";
import codesService from "../Labels/VarianceCode/varianceCode.service";
import itemIntakeService from "../ItemIntake/itemIntake.service";
import uomService from "../UOM/uom.service";

const WORK_ORDER_STATUSES = [
  "RELEASED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const WORK_ORDER_TYPES = ["BUILD", "REWORK", "KITTING", "REPAIR"];

const WORK_ORDER_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const DEFAULT_UNIT_OF_MEASURE_OPTIONS = [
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
  const listKeys = [
    ...new Set([...keys, "results", "content", "items", "data"]),
  ];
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

const getIntakeAvailableQuantity = (intake) => {
  const raw =
    intake?.remainingConsumableQuantity ??
    intake?.consumableQuantity ??
    0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getAvailableTrackingOptions = (intakes, trackedBy) => {
  if (trackedBy === "LOT") {
    const quantitiesByLot = new Map();
    for (const intake of intakes) {
      const lotNumber = String(intake?.lotNumber ?? "").trim();
      if (!lotNumber) continue;
      const quantity = getIntakeAvailableQuantity(intake);
      quantitiesByLot.set(
        lotNumber,
        (quantitiesByLot.get(lotNumber) ?? 0) + quantity
      );
    }
    return Array.from(quantitiesByLot, ([lotNumber, quantity]) => ({
      value: lotNumber,
      label: `${lotNumber} (${quantity} available)`,
    }));
  }

  return intakes
    .filter((intake) => hasValue(intake?.serialNumber))
    .map((intake) => {
      const serialNumber = String(intake.serialNumber).trim();
      return {
        value: serialNumber,
        label: `${serialNumber}${
          intake.expirationDate ? ` (expires ${intake.expirationDate})` : ""
        }`,
      };
    });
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
  if (!["LOT", "SERIAL"].includes(rec?.trackedBy) || rec?.isAllocated) {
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

  return Number((effectiveQty - baselineDeducted).toFixed(6));
};

const getSelectedLotsAvailableQty = (intakes, selectedLots) => {
  const lotSet = new Set(selectedLots);
  return intakes.reduce((sum, intake) => {
    const lot = String(intake?.lotNumber ?? "").trim();
    if (!lot || !lotSet.has(lot)) return sum;
    return sum + getIntakeAvailableQuantity(intake);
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

const formatAllocationOption = (allocation) => {
  const parts = [`#${allocation.id}`];
  const qty =
    allocation?.consumableQuantity ?? allocation?.allocationQuantity ?? null;
  const uom =
    allocation?.consumableUnitOfMeasure ??
    allocation?.allocationUnitOfMeasure ??
    "";
  if (qty != null) {
    parts.push(`${qty}${uom ? ` ${uom}` : ""}`);
  }
  if (allocation?.status) {
    parts.push(`(${allocation.status})`);
  }
  return parts.join(" — ");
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
    scrappedQuantity: hasValue(workOrder?.scrappedQuantity)
      ? String(workOrder.scrappedQuantity)
      : "0",
    scrappedNotes: workOrder?.scrappedNotes ?? "",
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
          rec?.consumptionMode ?? "CONSUMABLE"
        ).toUpperCase(),
        isAllocated: Boolean(rec?.isAllocated),
        requireUserSpecifiedTracking: Boolean(
          rec?.requireUserSpecifiedTracking
        ),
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
        scrappedQuantity: hasValue(rec?.scrappedQuantity)
          ? String(rec.scrappedQuantity)
          : "0",
        scrappedNotes: rec?.scrappedNotes ?? "",
        varianceReasonCode: rec?.varianceReasonCode ?? "",
        sourceAllocationId: hasValue(rec?.sourceAllocationId)
          ? String(rec.sourceAllocationId)
          : "",
        notes: rec?.notes ?? "",
      };
    }),
  };
};

const EditWorkOrderModalContent = ({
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
  const [uomOptions, setUomOptions] = useState(DEFAULT_UNIT_OF_MEASURE_OPTIONS);
  const [varianceCodes, setVarianceCodes] = useState([]);
  const [allocationsByItemId, setAllocationsByItemId] = useState({});
  const [trackingOptionsByItemId, setTrackingOptionsByItemId] = useState({});
  const [trackingSelections, setTrackingSelections] = useState({});
  const [additionalTrackingSelections, setAdditionalTrackingSelections] =
    useState({});
  const [isLoadingTrackingOptions, setIsLoadingTrackingOptions] =
    useState(false);
  const [trackingLoadError, setTrackingLoadError] = useState("");

  const normalizedWorkOrderStatus = normalizeStatus(workOrder.status);
  const normalizedFormStatus = normalizeStatus(form.status);
  const isReleasedWorkOrder = normalizedWorkOrderStatus === "RELEASED";
  const canEditExecutionQty =
    normalizedFormStatus === "IN_PROGRESS" ||
    (normalizedWorkOrderStatus === "IN_PROGRESS" &&
      normalizedFormStatus === "COMPLETED");
  const isStartingReleasedOrder =
    normalizedWorkOrderStatus === "RELEASED" &&
    normalizedFormStatus === "IN_PROGRESS";
  const isAdditionalTrackingActive =
    (normalizedWorkOrderStatus === "IN_PROGRESS" ||
      normalizedWorkOrderStatus === "ON_HOLD") &&
    normalizedFormStatus !== "CANCELLED";

  // Load dynamic UOMs and variance reason codes
  useEffect(() => {
    let active = true;

    const loadReferenceLists = async () => {
      try {
        const [uomsRes, codesRes] = await Promise.all([
          uomService.getAllUoms(),
          codesService.getAllVarianceCodes(),
        ]);
        if (!active) return;

        if (uomsRes && !uomsRes.isError) {
          const list = extractList(uomsRes)
            .map((uom) => String(uom?.code ?? "").trim().toUpperCase())
            .filter(Boolean);
          if (list.length > 0) {
            setUomOptions(list);
          }
        }

        if (codesRes && !codesRes.isError) {
          const list = extractList(codesRes).filter((c) => c?.code);
          setVarianceCodes(list);
        }
      } catch (err) {
        console.error(
          "Failed to load UOMs or variance reason codes for work order:",
          err
        );
      }
    };

    loadReferenceLists();
    return () => {
      active = false;
    };
  }, []);

  // Load inventory allocations for allocated component rows
  const allocatedComponentIds = useMemo(() => {
    const ids = new Set();
    for (const rec of sourceReconciliations) {
      if (rec?.isAllocated && rec?.componentItemId != null) {
        ids.add(rec.componentItemId);
      }
    }
    return Array.from(ids);
  }, [sourceReconciliations]);

  useEffect(() => {
    if (allocatedComponentIds.length === 0) return undefined;

    let active = true;
    const loadAllocations = async () => {
      try {
        const results = await Promise.all(
          allocatedComponentIds.map(async (itemId) => {
            const res = await allocationService.getAllAllocations({
              itemId,
              page: 1,
              limit: 100,
            });
            if (res?.isError) return [String(itemId), []];
            return [String(itemId), extractList(res)];
          })
        );
        if (active) {
          setAllocationsByItemId(Object.fromEntries(results));
        }
      } catch (err) {
        console.error("Failed to load component allocations:", err);
      }
    };

    loadAllocations();
    return () => {
      active = false;
    };
  }, [allocatedComponentIds]);

  const trackingRowsToLoad = useMemo(() => {
    const byItemId = new Map();

    if (isStartingReleasedOrder) {
      for (const rec of sourceReconciliations) {
        if (
          rec?.requireUserSpecifiedTracking &&
          ["LOT", "SERIAL"].includes(
            String(rec?.trackedBy ?? "").toUpperCase()
          ) &&
          !rec?.isAllocated &&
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
    if (trackingRowsToLoad.length === 0) {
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
              (intake) => getIntakeAvailableQuantity(intake) > 0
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
  }, [trackingRowsKey]);

  // Prevent background page scrolling while modal is open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    if (name === "status") {
      const nextStatus = normalizeStatus(value);
      if (
        !(
          normalizedWorkOrderStatus === "RELEASED" &&
          nextStatus === "IN_PROGRESS"
        )
      ) {
        setTrackingSelections({});
      }
      if (nextStatus === "CANCELLED") {
        setAdditionalTrackingSelections({});
      }
    }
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
    if (
      !parsedQuantity ||
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setError("Target quantity must be a whole number greater than 0.");
      return;
    }

    const parsedCompleted =
      form.completedQuantity === "" ? 0 : Number(form.completedQuantity);
    if (
      Number.isNaN(parsedCompleted) ||
      !Number.isInteger(parsedCompleted) ||
      parsedCompleted < 0
    ) {
      setError("Completed quantity must be a whole number of 0 or greater.");
      return;
    }

    const parsedScrapped =
      form.scrappedQuantity === "" ? 0 : Number(form.scrappedQuantity);
    if (
      Number.isNaN(parsedScrapped) ||
      !Number.isInteger(parsedScrapped) ||
      parsedScrapped < 0
    ) {
      setError("Scrapped quantity must be a whole number of 0 or greater.");
      return;
    }

    if (parsedCompleted + parsedScrapped > parsedQuantity) {
      setError(
        `Completed qty (${parsedCompleted}) + scrapped qty (${parsedScrapped}) cannot exceed target quantity (${parsedQuantity}).`
      );
      return;
    }

    const trimmedScrappedNotes = form.scrappedNotes.trim();
    if (parsedScrapped > 0 && trimmedScrappedNotes.length === 0) {
      setError("Scrapped notes are required when scrapped quantity is greater than 0.");
      return;
    }

    const targetStatus = normalizeStatus(form.status);
    if (targetStatus === "COMPLETED") {
      if (parsedCompleted + parsedScrapped <= 0) {
        setError(
          "Completed quantity plus scrapped quantity must be greater than 0 to complete this work order."
        );
        return;
      }
      if (Number(workOrder?.issues ?? 0) > 0) {
        setError(
          "Resolve all open fulfillment issues before marking this work order COMPLETED."
        );
        return;
      }
    }

    const trimmedNotes = form.notes.trim();
    if (
      normalizedWorkOrderStatus !== "ON_HOLD" &&
      targetStatus === "ON_HOLD"
    ) {
      const existingNotes = String(workOrder?.notes ?? "").trim();
      if (!trimmedNotes || (existingNotes && trimmedNotes === existingNotes)) {
        setError(
          existingNotes
            ? "Moving this work order to ON_HOLD requires adding an addendum to the notes."
            : "Moving this work order to ON_HOLD requires a note."
        );
        return;
      }
    }

    const startingReleasedOrder =
      normalizedWorkOrderStatus === "RELEASED" &&
      targetStatus === "IN_PROGRESS";
    const additionalTrackingEnabled =
      (normalizedWorkOrderStatus === "IN_PROGRESS" ||
        normalizedWorkOrderStatus === "ON_HOLD") &&
      targetStatus !== "CANCELLED";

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
          rec.isAllocated
        ) {
          continue;
        }

        const selection = trackingSelections[String(rec.componentItemId)] ?? [];
        if (rec.trackedBy === "LOT" && selection.length === 0) {
          setError(
            `Select one or more available lots for ${rec.componentItemNumber}.`
          );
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
    if (
      hasAdditionalTrackedRows &&
      (isLoadingTrackingOptions || trackingLoadError)
    ) {
      setError(
        trackingLoadError ||
          "Wait for available lot or serial numbers to finish loading."
      );
      return;
    }

    const assignedTo = form.assignedTo === "" ? null : Number(form.assignedTo);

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

      const rawRecScrapped = String(rec.scrappedQuantity ?? "").trim();
      const numRecScrapped = rawRecScrapped === "" ? 0 : Number(rawRecScrapped);
      if (Number.isNaN(numRecScrapped) || numRecScrapped < 0) {
        setError(
          `Scrapped quantity for ${rec.componentItemNumber} must be 0 or greater.`
        );
        return;
      }
      if (numRecScrapped > numQty) {
        setError(
          `Scrapped quantity (${numRecScrapped}) for ${rec.componentItemNumber} cannot exceed quantity used (${numQty}).`
        );
        return;
      }

      const trimmedRecScrappedNotes = String(rec.scrappedNotes ?? "").trim();
      if (numRecScrapped > 0 && trimmedRecScrappedNotes.length === 0) {
        setError(
          `Scrapped notes are required for ${rec.componentItemNumber} when scrapped quantity is greater than 0.`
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
            (rec.requireUserSpecifiedTracking ||
              additionalSelection.length > 0) &&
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
      const varianceReasonCode = String(rec.varianceReasonCode ?? "")
        .trim()
        .toUpperCase();
      const sourceAllocationId =
        rec.sourceAllocationId !== "" ? Number(rec.sourceAllocationId) : null;

      reconciliationUpdates.push({
        reconciliationId: rec.reconciliationId,
        componentItemId: rec.componentItemId,
        componentUom: rec.componentUom || "EA",
        actualQuantityUsed: numQty,
        scrappedQuantity: numRecScrapped,
        scrappedNotes:
          trimmedRecScrappedNotes.length > 0 ? trimmedRecScrappedNotes : null,
        varianceReasonCode:
          varianceReasonCode.length > 0 ? varianceReasonCode : null,
        sourceAllocationId:
          sourceAllocationId != null && Number.isFinite(sourceAllocationId)
            ? sourceAllocationId
            : null,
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
      ...(isReleasedWorkOrder ? { quantity: parsedQuantity } : {}),
      ...(canEditExecutionQty
        ? {
            completedQuantity: parsedCompleted,
            scrappedQuantity: parsedScrapped,
            scrappedNotes:
              trimmedScrappedNotes.length > 0 ? trimmedScrappedNotes : null,
          }
        : {}),
      status: targetStatus,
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
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update work order."
      );
    } finally {
      setSubmitting(false);
    }
  };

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
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable my-3 my-sm-4">
        <div
          className="modal-content d-flex flex-column"
          style={{ maxHeight: "calc(100vh - 2rem)" }}
        >
          <div className="modal-header flex-shrink-0">
            <h5 className="modal-title">
              {title}
              {workOrder?.workOrderNumber
                ? `: ${workOrder.workOrderNumber}`
                : ""}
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
              {Number(workOrder?.issues ?? 0) > 0 && (
                <div className="alert alert-warning py-2" role="alert">
                  This work order has {workOrder.issues} open fulfillment
                  issue(s) that must be resolved before completion.
                </div>
              )}

              <div className="row g-3 mb-3">
                <div className="col-md-3">
                  <label className="form-label fw-semibold">Work Order #</label>
                  <input
                    type="text"
                    className="form-control"
                    value={workOrder?.workOrderNumber ?? "—"}
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-3">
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

                <div className="col-md-3">
                  <label className="form-label fw-semibold">BOM Revision</label>
                  <input
                    type="text"
                    className="form-control"
                    value={
                      workOrder?.bomRevisionId != null
                        ? `#${workOrder.bomRevisionId}`
                        : "—"
                    }
                    disabled
                    readOnly
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="workOrderType"
                    className="form-label fw-semibold"
                  >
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
                  <label
                    htmlFor="assignedTo"
                    className="form-label fw-semibold"
                  >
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

                <div className="col-md-3">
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
                    disabled={!isReleasedWorkOrder}
                    required
                  />
                  {!isReleasedWorkOrder && (
                    <div className="form-text">
                      Quantity can only be changed while RELEASED.
                    </div>
                  )}
                </div>

                <div className="col-md-3">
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
                    disabled={!canEditExecutionQty}
                  />
                </div>

                <div className="col-md-3">
                  <label
                    htmlFor="scrappedQuantity"
                    className="form-label fw-semibold"
                  >
                    Scrapped Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    id="scrappedQuantity"
                    name="scrappedQuantity"
                    value={form.scrappedQuantity}
                    onChange={handleFieldChange}
                    disabled={!canEditExecutionQty}
                  />
                </div>

                <div className="col-md-3">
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

                {(Number(form.scrappedQuantity) > 0 ||
                  form.scrappedNotes.trim().length > 0) && (
                  <div className="col-12">
                    <label
                      htmlFor="scrappedNotes"
                      className="form-label fw-semibold"
                    >
                      Scrapped Notes{" "}
                      {Number(form.scrappedQuantity) > 0 && (
                        <span className="text-danger">*</span>
                      )}
                    </label>
                    <textarea
                      className="form-control"
                      id="scrappedNotes"
                      name="scrappedNotes"
                      rows="2"
                      maxLength="1000"
                      value={form.scrappedNotes}
                      onChange={handleFieldChange}
                      disabled={!canEditExecutionQty}
                      required={Number(form.scrappedQuantity) > 0}
                      placeholder="Explain why output units were scrapped..."
                    />
                  </div>
                )}

                <div className="col-12">
                  <label htmlFor="notes" className="form-label fw-semibold">
                    Notes
                    {normalizedWorkOrderStatus !== "ON_HOLD" &&
                      normalizedFormStatus === "ON_HOLD" && (
                        <span className="text-danger"> *</span>
                      )}
                  </label>
                  <textarea
                    className="form-control"
                    id="notes"
                    name="notes"
                    rows="2"
                    maxLength="1000"
                    value={form.notes}
                    onChange={handleFieldChange}
                    placeholder="Optional work order notes..."
                  />
                  {normalizedWorkOrderStatus !== "ON_HOLD" &&
                    normalizedFormStatus === "ON_HOLD" && (
                      <div className="form-text">
                        Moving to ON_HOLD requires adding a reason note.
                      </div>
                    )}
                </div>
              </div>

              {trackingNumbers.length > 0 && (
                <section className="mb-4" aria-label="Product tracking numbers">
                  <h6>Product Lot / Serial Numbers</h6>
                  <p className="text-muted">
                    Use these assigned identifiers to label the finished
                    product.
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
                  <h6 className="mb-0">
                    Work Order Reconciliations (Materials)
                  </h6>
                  <small className="text-muted">
                    Unspecified components are issued FIFO, or FEFO when
                    expiration dates apply.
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
                            <th style={{ width: "95px" }}>UOM</th>
                            <th>Qty Needed</th>
                            <th style={{ minWidth: "185px" }}>
                              Tracking / Allocation
                            </th>
                            <th style={{ width: "110px" }}>Qty Used</th>
                            <th style={{ width: "110px" }}>Scrapped</th>
                            <th style={{ minWidth: "155px" }}>
                              Variance Reason
                            </th>
                            <th style={{ minWidth: "155px" }}>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {form.reconciliations.map((rec, index) => {
                            const requiresSelection =
                              rec.requireUserSpecifiedTracking &&
                              ["LOT", "SERIAL"].includes(rec.trackedBy) &&
                              !rec.isAllocated;
                            const trackingOptions = getAvailableTrackingOptions(
                              trackingOptionsByItemId[
                                String(rec.componentItemId)
                              ] ?? [],
                              rec.trackedBy
                            );
                            const additionalQty = isAdditionalTrackingActive
                              ? getAdditionalTrackedQuantity(rec)
                              : 0;
                            const recordedNumbers =
                              rec.trackedBy === "SERIAL"
                                ? rec.serialNumbers
                                : rec.lotNumbers;
                            const rowUomOptions = uomOptions.includes(
                              rec.componentUom
                            )
                              ? uomOptions
                              : [rec.componentUom, ...uomOptions];
                            const itemAllocations =
                              allocationsByItemId[
                                String(rec.componentItemId)
                              ] ?? [];
                            const recScrappedNum = Number(
                              rec.scrappedQuantity || 0
                            );

                            return (
                              <tr key={rec.key}>
                                <td className="fw-medium">
                                  <div>{rec.componentItemNumber}</div>
                                  {rec.isAllocated && (
                                    <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
                                      Allocated
                                    </span>
                                  )}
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
                                    {rowUomOptions.map((uom) => (
                                      <option key={uom} value={uom}>
                                        {uom}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>{formatQuantity(rec.expectedQuantity)}</td>
                                <td>
                                  {rec.isAllocated ? (
                                    <div>
                                      <select
                                        className="form-select form-select-sm"
                                        aria-label={`Source allocation for ${rec.componentItemNumber}`}
                                        value={rec.sourceAllocationId}
                                        onChange={(e) =>
                                          handleReconciliationChange(
                                            index,
                                            "sourceAllocationId",
                                            e.target.value
                                          )
                                        }
                                      >
                                        <option value="">
                                          {itemAllocations.length > 0
                                            ? "Select allocation..."
                                            : "No allocations found"}
                                        </option>
                                        {itemAllocations.map((alloc) => (
                                          <option
                                            key={alloc.id}
                                            value={alloc.id}
                                          >
                                            {formatAllocationOption(alloc)}
                                          </option>
                                        ))}
                                      </select>
                                      {recordedNumbers.length > 0 && (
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
                                      )}
                                    </div>
                                  ) : requiresSelection &&
                                    isStartingReleasedOrder ? (
                                    <>
                                      <select
                                        className="form-select form-select-sm"
                                        multiple
                                        aria-label={`${rec.componentItemNumber} available ${rec.trackedBy.toLowerCase()} numbers`}
                                        value={
                                          trackingSelections[
                                            String(rec.componentItemId)
                                          ] ?? []
                                        }
                                        onChange={(event) =>
                                          setTrackingSelections((previous) => ({
                                            ...previous,
                                            [String(rec.componentItemId)]:
                                              Array.from(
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
                                          <option
                                            key={option.value}
                                            value={option.value}
                                          >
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
                                        <div
                                          className={
                                            additionalQty > 0 ? "mb-2" : ""
                                          }
                                        >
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
                                                      event.target
                                                        .selectedOptions,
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
                                    type="number"
                                    step="any"
                                    min="0"
                                    className="form-control form-control-sm"
                                    aria-label={`Scrapped quantity for ${rec.componentItemNumber}`}
                                    value={rec.scrappedQuantity}
                                    onChange={(e) =>
                                      handleReconciliationChange(
                                        index,
                                        "scrappedQuantity",
                                        e.target.value
                                      )
                                    }
                                    placeholder="0"
                                  />
                                  {(recScrappedNum > 0 ||
                                    String(rec.scrappedNotes ?? "").trim()
                                      .length > 0) && (
                                    <input
                                      type="text"
                                      maxLength="1000"
                                      className="form-control form-control-sm mt-1"
                                      aria-label={`Scrapped notes for ${rec.componentItemNumber}`}
                                      value={rec.scrappedNotes}
                                      onChange={(e) =>
                                        handleReconciliationChange(
                                          index,
                                          "scrappedNotes",
                                          e.target.value
                                        )
                                      }
                                      required={recScrappedNum > 0}
                                      placeholder="Scrapped reason *"
                                    />
                                  )}
                                </td>
                                <td>
                                  <select
                                    className="form-select form-select-sm"
                                    aria-label={`Variance reason for ${rec.componentItemNumber}`}
                                    value={rec.varianceReasonCode}
                                    onChange={(e) =>
                                      handleReconciliationChange(
                                        index,
                                        "varianceReasonCode",
                                        e.target.value
                                      )
                                    }
                                  >
                                    <option value="">None</option>
                                    {rec.varianceReasonCode &&
                                      !varianceCodes.some(
                                        (c) =>
                                          c.code === rec.varianceReasonCode
                                      ) && (
                                        <option value={rec.varianceReasonCode}>
                                          {rec.varianceReasonCode}
                                        </option>
                                      )}
                                    {varianceCodes.map((reason) => (
                                      <option
                                        key={reason.code}
                                        value={reason.code}
                                      >
                                        {reason.name
                                          ? `${reason.name} (${reason.code})`
                                          : reason.code}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  <input
                                    type="text"
                                    maxLength="1000"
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

const EditWorkOrderModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const workOrder = data?.workOrder ?? data ?? {};
  const modalKey = `${workOrder?.id ?? "wo"}-${workOrder?.updatedAt ?? "init"}`;
  return <EditWorkOrderModalContent key={modalKey} data={data} {...props} />;
};

export default EditWorkOrderModal;
