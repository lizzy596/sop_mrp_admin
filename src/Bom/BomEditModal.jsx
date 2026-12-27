import React, { useState, useEffect, useMemo, useRef } from "react";
import BomItem from "./BomItem";
import bomService from "./bom.service";
import itemService from "../Item/item.service";

const ALLOWED_PARENT_ITEM_TYPES = new Set(["COMPONENT", "FINAL"]);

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

const buildCreateBomItemDto = (parentItemId, item) => {
  const dto = {
    parentItemId: Number(parentItemId),
    childItemId: Number(item.childItemId),
    quantity: Number(item.quantity),
    requireUserSpecifiedTracking: Boolean(item.requireUserSpecifiedTracking),
  };

  const uom = getItemUom(item);
  if (uom) {
    dto.unitOfMeasure = uom;
  }

  return dto;
};

const BomEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const nextTempIdRef = useRef(1);
  const [parentItemId, setParentItemId] = useState("");
  const [parentItemNumber, setParentItemNumber] = useState("");
  const [parentItemOptions, setParentItemOptions] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [components, setComponents] = useState([]);
  const [removedComponents, setRemovedComponents] = useState([]);
  const [error, setError] = useState("");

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
          sortBy: "itemNumber",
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
      const initialId = data?.bom?.itemId ?? data?.parentItemId ?? "";
      setParentItemId(
        initialId !== "" && initialId !== null ? String(initialId) : ""
      );
      setParentItemNumber(
        data?.bom?.itemNumber || data?.bom?.productNumber || data?.itemNumber || ""
      );
      setComponents(
        data?.items?.map((item, index) => ({
          id: item.id ?? `existing-${index}`,
          bomItemId: item.id ?? null,
          childItemId: item.childItemId ?? "",
          childItemNumber: item.childItemNumber || "",
          unitOfMeasure: getItemUom(item),
          trackedBy: item.trackedBy ?? "UNTRACKED",
          requireUserSpecifiedTracking: Boolean(item.requireUserSpecifiedTracking),
          quantity: item.quantity,
          isExisting: Boolean(item.id),
        })) || []
      );
      setRemovedComponents([]);
      setError("");
    } else {
      setParentItemId("");
      setParentItemNumber("");
      setComponents([]);
      setRemovedComponents([]);
      setError("");
    }
  }, [data, isOpen]);

  const isEditingExistingBom = Boolean(
    data?.bom?.id ?? data?.id ?? data?.bom?.itemId
  );

  const hasCurrentParentInOptions = useMemo(() => {
    if (!parentItemId) {
      return true;
    }
    return parentItemOptions.some(
      (item) => String(item?.id) === String(parentItemId)
    );
  }, [parentItemId, parentItemOptions]);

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
      ...prev,
      {
        id: tempId,
        bomItemId: null,
        childItemId: "",
        childItemNumber: "",
        unitOfMeasure: "",
        quantity: 1,
        isExisting: false,
      },
    ]);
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
  };

  const onSubmitForm = async (e) => {
    e.preventDefault();
    setError("");

    if (!parentItemId || Number(parentItemId) <= 0) {
      setError(
        "Please select a product (COMPONENT or FINAL item) for this BOM."
      );
      return;
    }

    for (let i = 0; i < components.length; i++) {
      if (!components[i].childItemId || Number(components[i].childItemId) <= 0) {
        setError(`Row ${i + 1}: Valid Child Item ID is required.`);
        return;
      }
      if (components[i].quantity === "" || Number(components[i].quantity) <= 0) {
        setError(`Row ${i + 1}: Quantity must be greater than 0.`);
        return;
      }
    }

    try {
      const parentIdNum = Number(parentItemId);

      // 1. Delete removed existing BOM items
      console.log("delete bom item");
      await Promise.all(
        removedComponents.map((bomItemId) => bomService.deleteBomItem(bomItemId))
      );

      // 2. Update existing BOM items
      const existingItems = components.filter(
        (item) => item.isExisting && item.bomItemId
      );
      console.log("UPDATE BOM ITEM");

      await Promise.all(
        existingItems.map((item) =>
          bomService.updateBomItem(item.bomItemId, {
            parentItemId: parentIdNum,
            childItemId: Number(item.childItemId),
            quantity: Number(item.quantity),
            requireUserSpecifiedTracking: Boolean(item.requireUserSpecifiedTracking),
          })
        )
      );

      // 3. When creating a new BOM, create the BOM header first
      if (!isEditingExistingBom) {
        const selectedParent = parentItemOptions.find(
          (item) => String(item?.id) === String(parentItemId)
        );
        console.log("CREATE BOM");
        await bomService.createBom({
          itemId: parentIdNum,
          itemDescription:
            selectedParent?.description || parentItemNumber || "",
        });
      }

      // 4. Create newly added BOM items only if component rows were entered
      const newItems = components.filter((item) => !item.isExisting);
      if (newItems.length > 0) {
        const formattedNewItems = newItems.map((item) =>
          buildCreateBomItemDto(parentIdNum, item)
        );

        if (formattedNewItems.length === 1) {
          console.log("CREATE BOM ITEM");
          await bomService.createBomItem(formattedNewItems[0]);
        } else {
          console.log("create bom item batch");
          await bomService.createBomItemsBatch({
            parentItemId: parentIdNum,
            items: formattedNewItems,
          });
        }
      }

      handleSubmit?.();
      toggle?.();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save BOM items");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <form onSubmit={onSubmitForm}>
            <div className="modal-header">
              <h5 className="modal-title">
                {title || "Edit BOM Items"}
                {parentItemNumber ? `: ${parentItemNumber}` : ""}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={toggle}
              ></button>
            </div>

            <div className="modal-body">
              {error && <div className="alert alert-danger">{error}</div>}

              <div className="mb-4">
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

              <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                <h6 className="m-0">BOM Components</h6>
                <button
                  type="button"
                  style={{ borderWidth: "2px", fontWeight: "600" }}
                  className="btn btn-sm btn-outline-success"
                  onClick={handleAddComponent}
                >
                  <i className="bi bi-plus"></i> Add Component
                </button>
              </div>

              {components.length > 0 ? (
                components.map((item) => (
                  <BomItem
                    key={item.id}
                    data={item}
                    isEditable={true}
                    onChange={handleItemChange}
                    onRemove={handleRemoveComponent}
                  />
                ))
              ) : (
                <p className="text-muted">
                  No components added yet. Click &apos;Add Component&apos; to
                  start.
                </p>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={toggle}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BomEditModal;