import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import BomItem from "./BomItem";
import bomService from "./bom.service";
import itemService from "../Item/item.service";

const ALLOWED_PARENT_ITEM_TYPES = new Set(["COMPONENT", "FINAL"]);

const STATUS_BADGE_CLASSES = {
  ACTIVE: "bg-success",
  DRAFT: "bg-warning text-dark",
  ARCHIVED: "bg-secondary",
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
};

const extractItemsList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.results)) {
    return payload.results;
  }
  if (Array.isArray(payload?.content)) {
    return payload.content;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  return [];
};

const getItemType = (item) =>
  String(item?.itemType ?? item?.item_type ?? item?.type ?? "").toUpperCase();

const getItemUom = (item) =>
  item?.unitOfMeasure ?? item?.unit_of_measure ?? item?.uom ?? "";

const mapApiItemsToComponents = (items) =>
  (Array.isArray(items) ? items : []).map((item, index) => ({
    id: item.id ?? `existing-${index}`,
    bomItemId: item.id ?? null,
    lineNumber:
      item.lineNumber !== undefined && item.lineNumber !== null
        ? String(item.lineNumber)
        : "",
    childItemId: item.childItemId ?? "",
    childItemNumber: item.childItemNumber || "",
    unitOfMeasure: getItemUom(item),
    trackedBy: item.trackedBy ?? "UNTRACKED",
    requireUserSpecifiedTracking: Boolean(item.requireUserSpecifiedTracking),
    quantity: item.quantity,
    notes: item.notes ?? "",
    isExisting: Boolean(item.id),
  }));

const parseOptionalPositiveInt = (value) => {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : NaN;
};

const buildBomItemDetail = (item) => {
  const detail = {
    childItemId: Number(item.childItemId),
    quantity: Number(item.quantity),
    requireUserSpecifiedTracking: Boolean(item.requireUserSpecifiedTracking),
  };

  const lineNum = parseOptionalPositiveInt(item.lineNumber);
  if (lineNum !== null && !Number.isNaN(lineNum)) {
    detail.lineNumber = lineNum;
  }

  const uom = getItemUom(item);
  if (uom) {
    detail.unitOfMeasure = uom;
  }

  const trimmedNotes =
    typeof item.notes === "string" ? item.notes.trim() : "";
  if (trimmedNotes) {
    detail.notes = trimmedNotes;
  }

  return detail;
};

const buildCreateBomItemDto = (bomRevisionId, parentItemId, item) => ({
  bomRevisionId: bomRevisionId ? Number(bomRevisionId) : null,
  parentItemId: Number(parentItemId),
  ...buildBomItemDetail(item),
});

const getErrorMessage = (errOrRes, fallback) =>
  errOrRes?.data?.message ||
  errOrRes?.response?.data?.message ||
  errOrRes?.message ||
  fallback;

const ensureSuccess = (res, fallback) => {
  if (res?.isError) {
    throw new Error(getErrorMessage(res, fallback));
  }
  return res;
};

const BomEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const nextTempIdRef = useRef(1);
  const [bomId, setBomId] = useState(null);
  const [parentItemId, setParentItemId] = useState("");
  const [parentItemNumber, setParentItemNumber] = useState("");
  const [assemblyNotes, setAssemblyNotes] = useState("");
  const [parentItemOptions, setParentItemOptions] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  const [revisions, setRevisions] = useState([]);
  const [selectedRevisionId, setSelectedRevisionId] = useState("");
  const [isLoadingRevision, setIsLoadingRevision] = useState(false);

  const [showNewRevisionForm, setShowNewRevisionForm] = useState(false);
  const [newRevisionCode, setNewRevisionCode] = useState("");
  const [newRevisionSummary, setNewRevisionSummary] = useState("");
  const [cloneFromRevisionId, setCloneFromRevisionId] = useState("");
  const [isWorkingRevision, setIsWorkingRevision] = useState(false);

  const [components, setComponents] = useState([]);
  const [removedComponents, setRemovedComponents] = useState([]);
  const [hasUnsavedComponentChanges, setHasUnsavedComponentChanges] =
    useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = setTimeout(() => {
      setNotice("");
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [notice]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    const loadParentItems = async () => {
      setIsLoadingItems(true);
      try {
        const res = await itemService.getAllItems({
          page: 1,
          limit: 1000,
          itemType: "COMPONENT,FINAL",
          sortBy: "item_number",
          sortDir: "asc",
        });
        if (!active) {
          return;
        }
        const allItems = extractItemsList(res);
        const eligibleItems = allItems.filter((item) =>
          ALLOWED_PARENT_ITEM_TYPES.has(getItemType(item))
        );
        setParentItemOptions(eligibleItems);
      } catch (err) {
        console.error("Failed to load parent items for BOM:", err);
        if (active) {
          setParentItemOptions([]);
        }
      } finally {
        if (active) {
          setIsLoadingItems(false);
        }
      }
    };

    loadParentItems();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (data) {
      const nextBomId = data?.bom?.id ?? data?.id ?? null;
      const initialId = data?.bom?.itemId ?? data?.parentItemId ?? "";
      const revList = Array.isArray(data?.revisions) ? data.revisions : [];
      const initialRev = data?.activeRevision ?? revList[0] ?? null;

      setBomId(nextBomId);
      setParentItemId(
        initialId !== "" && initialId !== null ? String(initialId) : ""
      );
      setParentItemNumber(
        data?.bom?.itemNumber ||
          data?.itemNumber ||
          data?.bom?.productNumber ||
          ""
      );
      setAssemblyNotes(data?.bom?.assemblyNotes ?? "");
      setRevisions(revList);
      setSelectedRevisionId(
        initialRev?.id != null ? String(initialRev.id) : ""
      );
      setComponents(mapApiItemsToComponents(data?.items));
      setRemovedComponents([]);
      setHasUnsavedComponentChanges(false);
      setShowNewRevisionForm(false);
      setNewRevisionCode("");
      setNewRevisionSummary("");
      setCloneFromRevisionId(
        initialRev?.id != null ? String(initialRev.id) : ""
      );
      setError("");
      setNotice("");
    } else {
      setBomId(null);
      setParentItemId("");
      setParentItemNumber("");
      setAssemblyNotes("");
      setRevisions([]);
      setSelectedRevisionId("");
      setComponents([]);
      setRemovedComponents([]);
      setHasUnsavedComponentChanges(false);
      setShowNewRevisionForm(false);
      setNewRevisionCode("");
      setNewRevisionSummary("");
      setCloneFromRevisionId("");
      setError("");
      setNotice("");
    }
  }, [data, isOpen]);

  const isEditingExistingBom = Boolean(bomId);

  const selectedRevision = useMemo(
    () =>
      revisions.find((rev) => String(rev.id) === String(selectedRevisionId)) ||
      null,
    [revisions, selectedRevisionId]
  );

  const isDraftRevision = selectedRevision?.status === "DRAFT";
  const canEditComponents = !isEditingExistingBom || isDraftRevision;

  const hasCurrentParentInOptions = useMemo(() => {
    if (!parentItemId) {
      return true;
    }
    return parentItemOptions.some(
      (item) => String(item?.id) === String(parentItemId)
    );
  }, [parentItemId, parentItemOptions]);

  const loadRevisionById = useCallback(async (revisionId) => {
    if (!revisionId) {
      setComponents([]);
      setRemovedComponents([]);
      setHasUnsavedComponentChanges(false);
      return;
    }

    setIsLoadingRevision(true);
    setError("");
    try {
      const res = ensureSuccess(
        await bomService.getBomRevisionWithItems(revisionId),
        "Failed to load BOM revision."
      );
      const payload = res?.data;
      if (Array.isArray(payload?.revisions)) {
        setRevisions(payload.revisions);
      }
      if (payload?.bom?.assemblyNotes !== undefined) {
        setAssemblyNotes(payload.bom.assemblyNotes ?? "");
      }
      setSelectedRevisionId(String(revisionId));
      setComponents(mapApiItemsToComponents(payload?.items));
      setRemovedComponents([]);
      setHasUnsavedComponentChanges(false);
    } catch (err) {
      console.error("Failed to load BOM revision:", err);
      setError(getErrorMessage(err, "Failed to load BOM revision."));
    } finally {
      setIsLoadingRevision(false);
    }
  }, []);

  const handleRevisionSelectChange = async (event) => {
    const nextRevId = event.target.value;
    if (
      hasUnsavedComponentChanges &&
      !window.confirm(
        "You have unsaved component changes on this draft. Discard them and switch revisions?"
      )
    ) {
      return;
    }
    setNotice("");
    await loadRevisionById(nextRevId);
  };

  const handleOpenNewRevisionForm = () => {
    setError("");
    setNotice("");
    setNewRevisionCode("");
    setNewRevisionSummary("");
    const defaultClone =
      selectedRevision?.id ??
      revisions.find((r) => r.status === "ACTIVE")?.id ??
      revisions[0]?.id ??
      "";
    setCloneFromRevisionId(defaultClone !== "" ? String(defaultClone) : "");
    setShowNewRevisionForm(true);
  };

  const handleCreateDraftRevision = async () => {
    if (!bomId) return;
    setError("");
    setNotice("");
    setIsWorkingRevision(true);
    try {
      const requestBody = {};
      if (newRevisionCode.trim()) {
        requestBody.revisionCode = newRevisionCode.trim();
      }
      if (newRevisionSummary.trim()) {
        requestBody.changeSummary = newRevisionSummary.trim();
      }
      if (cloneFromRevisionId) {
        requestBody.cloneFromRevisionId = Number(cloneFromRevisionId);
      }

      const res = ensureSuccess(
        await bomService.createBomRevision(bomId, requestBody),
        "Failed to create draft revision."
      );
      const created = res?.data;
      setShowNewRevisionForm(false);
      setNewRevisionCode("");
      setNewRevisionSummary("");
      if (created?.id) {
        await loadRevisionById(created.id);
      }
      setNotice(
        `Created DRAFT revision ${created?.revisionCode ?? ""} (#${
          created?.revisionNumber ?? ""
        }).`
      );
      handleSubmit?.();
    } catch (err) {
      console.error("Failed to create draft BOM revision:", err);
      setError(getErrorMessage(err, "Failed to create draft revision."));
    } finally {
      setIsWorkingRevision(false);
    }
  };

  const handleActivateRevision = async () => {
    if (!selectedRevision?.id || !isDraftRevision) return;
    setError("");
    setNotice("");

    if (hasUnsavedComponentChanges) {
      setError(
        "Save your component changes before activating this draft revision."
      );
      return;
    }

    if (components.length === 0) {
      setError(
        "Add and save at least one component before activating this revision."
      );
      return;
    }

    if (
      !window.confirm(
        `Activate revision ${selectedRevision.revisionCode} (#${selectedRevision.revisionNumber})? Any currently active revision will be archived and this revision will become immutable.`
      )
    ) {
      return;
    }

    setIsWorkingRevision(true);
    try {
      ensureSuccess(
        await bomService.activateBomRevision(selectedRevision.id),
        "Failed to activate BOM revision."
      );
      await loadRevisionById(selectedRevision.id);
      setNotice(
        `Activated revision ${selectedRevision.revisionCode} (#${selectedRevision.revisionNumber}).`
      );
      handleSubmit?.();
    } catch (err) {
      console.error("Failed to activate BOM revision:", err);
      setError(getErrorMessage(err, "Failed to activate BOM revision."));
    } finally {
      setIsWorkingRevision(false);
    }
  };

  const handleDeleteDraftRevision = async () => {
    if (!selectedRevision?.id || !isDraftRevision || !bomId) return;
    setError("");
    setNotice("");

    if (
      !window.confirm(
        `Delete DRAFT revision ${selectedRevision.revisionCode} (#${selectedRevision.revisionNumber}) and all its draft components?`
      )
    ) {
      return;
    }

    setIsWorkingRevision(true);
    try {
      ensureSuccess(
        await bomService.deleteBomRevision(selectedRevision.id),
        "Failed to delete draft revision."
      );
      const bomRes = ensureSuccess(
        await bomService.getBomById(bomId),
        "Failed to reload BOM after deleting draft."
      );
      const payload = bomRes?.data;
      const nextRevs = Array.isArray(payload?.revisions)
        ? payload.revisions
        : [];
      const nextSelected = payload?.activeRevision ?? nextRevs[0] ?? null;
      setRevisions(nextRevs);
      setSelectedRevisionId(
        nextSelected?.id != null ? String(nextSelected.id) : ""
      );
      setComponents(mapApiItemsToComponents(payload?.items));
      setRemovedComponents([]);
      setHasUnsavedComponentChanges(false);
      setNotice(
        `Deleted DRAFT revision ${selectedRevision.revisionCode} (#${selectedRevision.revisionNumber}).`
      );
      handleSubmit?.();
    } catch (err) {
      console.error("Failed to delete draft BOM revision:", err);
      setError(getErrorMessage(err, "Failed to delete draft revision."));
    } finally {
      setIsWorkingRevision(false);
    }
  };

  const handleParentItemChange = (e) => {
    const selectedId = e.target.value;
    setParentItemId(selectedId);
    const matched = parentItemOptions.find(
      (item) => String(item?.id) === String(selectedId)
    );
    setParentItemNumber(matched?.itemNumber || "");
    setError("");
  };

  const handleAddComponent = () => {
    const tempId = `new-${nextTempIdRef.current++}`;
    setComponents((prev) => [
      {
        id: tempId,
        bomItemId: null,
        lineNumber: "",
        childItemId: "",
        childItemNumber: "",
        unitOfMeasure: "",
        trackedBy: "UNTRACKED",
        requireUserSpecifiedTracking: false,
        quantity: 1,
        notes: "",
        isExisting: false,
      },
      ...prev,
    ]);
    setHasUnsavedComponentChanges(true);
  };

  const handleItemChange = (id, fieldOrPatch, value) => {
    setComponents((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (typeof fieldOrPatch === "object" && fieldOrPatch !== null) {
          return { ...item, ...fieldOrPatch };
        }
        return { ...item, [fieldOrPatch]: value };
      })
    );
    setHasUnsavedComponentChanges(true);
  };

  const handleRemoveComponent = (id) => {
    setComponents((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.isExisting && target.bomItemId) {
        setRemovedComponents((removed) =>
          removed.includes(target.bomItemId)
            ? removed
            : [...removed, target.bomItemId]
        );
      }
      return prev.filter((item) => item.id !== id);
    });
    setHasUnsavedComponentChanges(true);
  };

  const onSubmitForm = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!parentItemId || Number(parentItemId) <= 0) {
      setError(
        "Please select a product (COMPONENT or FINAL item) for this BOM."
      );
      return;
    }

    if (canEditComponents) {
      const seenLineNumbers = new Set();
      for (let i = 0; i < components.length; i++) {
        const comp = components[i];
        if (!comp.childItemId || Number(comp.childItemId) <= 0) {
          setError(`Row ${i + 1}: Valid Child Item is required.`);
          return;
        }
        if (comp.quantity === "" || Number(comp.quantity) <= 0) {
          setError(`Row ${i + 1}: Quantity must be greater than 0.`);
          return;
        }
        const parsedLine = parseOptionalPositiveInt(comp.lineNumber);
        if (Number.isNaN(parsedLine)) {
          setError(
            `Row ${i + 1}: Line number must be a positive whole number or left blank.`
          );
          return;
        }
        if (parsedLine !== null) {
          if (seenLineNumbers.has(parsedLine)) {
            setError(
              `Row ${i + 1}: Duplicate line number ${parsedLine} in this revision.`
            );
            return;
          }
          seenLineNumbers.add(parsedLine);
        }
        if (comp.notes && comp.notes.length > 2000) {
          setError(`Row ${i + 1}: Notes must be at most 2000 characters.`);
          return;
        }
      }
    }

    setIsSaving(true);
    try {
      const parentIdNum = Number(parentItemId);
      const trimmedAssemblyNotes = assemblyNotes.trim() || null;

      if (!isEditingExistingBom) {
        // 1. Create BOM header (automatically creates v1 DRAFT revision)
        const createBomRes = ensureSuccess(
          await bomService.createBom({
            itemId: parentIdNum,
            assemblyNotes: trimmedAssemblyNotes,
          }),
          "Failed to create BOM."
        );
        const createdBomId = createBomRes?.data?.id;

        // 2. Resolve initial DRAFT revision ID
        let targetRevisionId = null;
        if (createdBomId) {
          const revRes = ensureSuccess(
            await bomService.getBomRevisions(createdBomId),
            "Failed to load initial BOM revision."
          );
          const revList = Array.isArray(revRes?.data) ? revRes.data : [];
          targetRevisionId =
            revList.find((r) => r.status === "DRAFT")?.id ??
            revList[0]?.id ??
            null;
        }

        // 3. Create newly added BOM items on the initial DRAFT revision
        if (components.length > 0) {
          if (components.length === 1) {
            ensureSuccess(
              await bomService.createBomItem(
                buildCreateBomItemDto(
                  targetRevisionId,
                  parentIdNum,
                  components[0]
                )
              ),
              "Failed to add BOM component."
            );
          } else {
            ensureSuccess(
              await bomService.createBomItemsBatch({
                bomRevisionId: targetRevisionId
                  ? Number(targetRevisionId)
                  : null,
                parentItemId: parentIdNum,
                items: components.map(buildBomItemDetail),
              }),
              "Failed to add BOM components."
            );
          }
        }
      } else {
        // 1. Update BOM header (assemblyNotes)
        ensureSuccess(
          await bomService.updateBom(bomId, {
            itemId: parentIdNum,
            assemblyNotes: trimmedAssemblyNotes,
          }),
          "Failed to update BOM."
        );

        // 2. Save component edits when editing a DRAFT revision
        if (isDraftRevision && selectedRevision?.id) {
          const targetRevisionId = Number(selectedRevision.id);

          for (const bomItemId of removedComponents) {
            ensureSuccess(
              await bomService.deleteBomItem(bomItemId),
              "Failed to delete BOM component."
            );
          }

          const existingItems = components.filter(
            (item) => item.isExisting && item.bomItemId
          );
          for (const item of existingItems) {
            const parsedLine = parseOptionalPositiveInt(item.lineNumber);
            const updateDto = {
              bomRevisionId: targetRevisionId,
              parentItemId: parentIdNum,
              childItemId: Number(item.childItemId),
              quantity: Number(item.quantity),
              requireUserSpecifiedTracking: Boolean(
                item.requireUserSpecifiedTracking
              ),
              notes: typeof item.notes === "string" ? item.notes.trim() : "",
            };
            if (parsedLine !== null && !Number.isNaN(parsedLine)) {
              updateDto.lineNumber = parsedLine;
            }
            const uom = getItemUom(item);
            if (uom) {
              updateDto.unitOfMeasure = uom;
            }
            ensureSuccess(
              await bomService.updateBomItem(item.bomItemId, updateDto),
              "Failed to update BOM component."
            );
          }

          const newItems = components.filter((item) => !item.isExisting);
          if (newItems.length > 0) {
            if (newItems.length === 1) {
              ensureSuccess(
                await bomService.createBomItem(
                  buildCreateBomItemDto(
                    targetRevisionId,
                    parentIdNum,
                    newItems[0]
                  )
                ),
                "Failed to add BOM component."
              );
            } else {
              ensureSuccess(
                await bomService.createBomItemsBatch({
                  bomRevisionId: targetRevisionId,
                  parentItemId: parentIdNum,
                  items: newItems.map(buildBomItemDetail),
                }),
                "Failed to add BOM components."
              );
            }
          }
        }
      }

      handleSubmit?.();
      toggle?.();
    } catch (err) {
      console.error("Failed to save BOM:", err);
      setError(getErrorMessage(err, "Failed to save BOM."));
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const statusBadgeClass =
    STATUS_BADGE_CLASSES[selectedRevision?.status] || "bg-secondary";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <form className="modal-content" onSubmit={onSubmitForm}>
          <div className="modal-header">
              <h5 className="modal-title">
                {title || "Edit BOM"}
                {parentItemNumber ? `: ${parentItemNumber}` : ""}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={toggle}
              ></button>
            </div>

            <div className="modal-body">
              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}
              {notice && (
                <div className="alert alert-success" role="status">
                  {notice}
                </div>
              )}

              <div className="row g-3 mb-3">
                <div className="col-12">
                  <label htmlFor="bomParentItemSelect" className="form-label">
                    Product / Parent Item (COMPONENT or FINAL){" "}
                    <span className="text-danger">*</span>
                  </label>
                  <select
                    id="bomParentItemSelect"
                    className="form-select"
                    value={parentItemId}
                    disabled={isLoadingItems || isEditingExistingBom}
                    onChange={handleParentItemChange}
                  >
                    <option value="">
                      {isLoadingItems
                        ? "Loading items..."
                        : "Select a COMPONENT or FINAL item"}
                    </option>
                    {!hasCurrentParentInOptions && (
                      <option value={parentItemId}>
                        {parentItemNumber || `Item #${parentItemId}`}
                      </option>
                    )}
                    {parentItemOptions.map((item) => {
                      const type = getItemType(item);
                      return (
                        <option key={item.id} value={String(item.id)}>
                          {item.itemNumber} ({type})
                          {item.description ? ` - ${item.description}` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="col-12">
                  <label htmlFor="bomAssemblyNotesInput" className="form-label">
                    Assembly Notes
                  </label>
                  <textarea
                    id="bomAssemblyNotesInput"
                    rows="2"
                    className="form-control"
                    placeholder="Optional assembly notes for this BOM"
                    value={assemblyNotes}
                    onChange={(e) => setAssemblyNotes(e.target.value)}
                  />
                </div>
              </div>

              {!isEditingExistingBom && (
                <div className="form-text mb-3">
                  Creating a BOM automatically creates Revision 1 in{" "}
                  <strong>DRAFT</strong> status. You can activate it or create
                  additional revisions after saving.
                </div>
              )}

              {isEditingExistingBom && (
                <div className="card mb-4">
                  <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <strong>Revisions</strong>
                      {selectedRevision && (
                        <span className={`badge ${statusBadgeClass}`}>
                          {selectedRevision.status}
                        </span>
                      )}
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        disabled={isWorkingRevision || isSaving}
                        onClick={handleOpenNewRevisionForm}
                      >
                        <i className="bi bi-plus-circle me-1"></i>New Revision
                      </button>
                      {isDraftRevision && (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            disabled={
                              isWorkingRevision ||
                              isSaving ||
                              isLoadingRevision ||
                              components.length === 0
                            }
                            onClick={handleActivateRevision}
                          >
                            <i className="bi bi-check-circle me-1"></i>Activate
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={isWorkingRevision || isSaving}
                            onClick={handleDeleteDraftRevision}
                          >
                            <i className="bi bi-trash me-1"></i>Delete Draft
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="card-body">
                    <div className="row g-3 align-items-end">
                      <div className="col-md-6">
                        <label
                          htmlFor="bomEditRevisionSelect"
                          className="form-label"
                        >
                          Selected Revision
                        </label>
                        <select
                          id="bomEditRevisionSelect"
                          className="form-select"
                          value={selectedRevisionId}
                          disabled={
                            isLoadingRevision ||
                            isWorkingRevision ||
                            revisions.length === 0
                          }
                          onChange={handleRevisionSelectChange}
                        >
                          {revisions.length === 0 ? (
                            <option value="">No revisions found</option>
                          ) : (
                            revisions.map((rev) => (
                              <option key={rev.id} value={String(rev.id)}>
                                Rev {rev.revisionCode} (#{rev.revisionNumber}) -{" "}
                                {rev.status}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      {selectedRevision && (
                        <div className="col-md-6 small text-muted">
                          <div>
                            <strong>Change Summary:</strong>{" "}
                            {selectedRevision.changeSummary ||
                              "No change summary"}
                          </div>
                          <div>
                            Created: {formatDateTime(selectedRevision.createdAt)}
                            {selectedRevision.activatedAt
                              ? ` | Activated: ${formatDateTime(
                                  selectedRevision.activatedAt
                                )}`
                              : ""}
                            {selectedRevision.archivedAt
                              ? ` | Archived: ${formatDateTime(
                                  selectedRevision.archivedAt
                                )}`
                              : ""}
                          </div>
                        </div>
                      )}
                    </div>

                    {showNewRevisionForm && (
                      <div className="border rounded p-3 mt-3 bg-light">
                        <h6 className="mb-3">Create New Draft Revision</h6>
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label
                              htmlFor="newBomRevisionCode"
                              className="form-label"
                            >
                              Revision Code
                            </label>
                            <input
                              id="newBomRevisionCode"
                              type="text"
                              className="form-control"
                              placeholder="Auto (e.g. 2, A, B)"
                              value={newRevisionCode}
                              disabled={isWorkingRevision}
                              onChange={(e) =>
                                setNewRevisionCode(e.target.value)
                              }
                            />
                            <div className="form-text">
                              Leave blank to auto-assign next number.
                            </div>
                          </div>

                          <div className="col-md-8">
                            <label
                              htmlFor="newBomCloneRevision"
                              className="form-label"
                            >
                              Clone Components From
                            </label>
                            <select
                              id="newBomCloneRevision"
                              className="form-select"
                              value={cloneFromRevisionId}
                              disabled={isWorkingRevision}
                              onChange={(e) =>
                                setCloneFromRevisionId(e.target.value)
                              }
                            >
                              <option value="">
                                Start empty (no components)
                              </option>
                              {revisions.map((rev) => (
                                <option key={rev.id} value={String(rev.id)}>
                                  Rev {rev.revisionCode} (#{rev.revisionNumber})
                                  - {rev.status}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="col-12">
                            <label
                              htmlFor="newBomChangeSummary"
                              className="form-label"
                            >
                              Change Summary
                            </label>
                            <textarea
                              id="newBomChangeSummary"
                              rows="2"
                              className="form-control"
                              placeholder="Optional summary of changes in this revision"
                              value={newRevisionSummary}
                              disabled={isWorkingRevision}
                              onChange={(e) =>
                                setNewRevisionSummary(e.target.value)
                              }
                            />
                          </div>

                          <div className="col-12 d-flex justify-content-end gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              disabled={isWorkingRevision}
                              onClick={() => setShowNewRevisionForm(false)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={isWorkingRevision}
                              onClick={handleCreateDraftRevision}
                            >
                              {isWorkingRevision
                                ? "Creating..."
                                : "Create Draft Revision"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedRevision && !isDraftRevision && (
                      <div className="alert alert-info mt-3 mb-0 py-2 small">
                        This revision is{" "}
                        <strong>{selectedRevision.status}</strong> and its
                        components are read-only. Click{" "}
                        <strong>New Revision</strong> to create a DRAFT revision
                        you can edit and activate.
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h6 className="m-0">
                  BOM Components
                  {selectedRevision
                    ? ` (Rev ${selectedRevision.revisionCode})`
                    : ""}
                </h6>
                {canEditComponents && (
                  <button
                    type="button"
                    style={{ borderWidth: "2px", fontWeight: "600" }}
                    className="btn btn-sm btn-outline-success"
                    disabled={isLoadingRevision || isWorkingRevision}
                    onClick={handleAddComponent}
                  >
                    <i className="bi bi-plus"></i> Add Component
                  </button>
                )}
              </div>

              {isLoadingRevision ? (
                <p className="text-muted">Loading revision components...</p>
              ) : components.length > 0 ? (
                components.map((item) => (
                  <BomItem
                    key={item.id}
                    data={item}
                    parentItemId={parentItemId}
                    isEditable={canEditComponents}
                    onChange={handleItemChange}
                    onRemove={handleRemoveComponent}
                  />
                ))
              ) : (
                <p className="text-muted">
                  {canEditComponents
                    ? "No components added yet. Click 'Add Component' to start."
                    : "No components in this revision."}
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isSaving || isWorkingRevision}
                onClick={toggle}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving || isWorkingRevision || isLoadingRevision}
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default BomEditModal;
