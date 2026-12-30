import { useCallback, useEffect, useMemo, useState } from "react";
import itemService from "../Item/item.service";
import itemUnitConversionService from "./itemUnitConversion.service";

const PAGE_SIZE = 100;

const getPayload = (response) => response?.data ?? response;

const getRows = (response) => {
  const payload = getPayload(response);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const ensureSuccess = (response, fallback) => {
  if (response?.isError) {
    throw new Error(response?.data?.message || fallback);
  }
};

const hasDistinctUnits = (item) =>
  Boolean(item?.unitOfAllocation) &&
  Boolean(item?.unitOfMeasure) &&
  item.unitOfAllocation !== item.unitOfMeasure;

const ItemUnitConversionEditModal = ({
  isOpen,
  toggle,
  data,
  handleSubmit,
  title,
}) => {
  const [items, setItems] = useState([]);
  const [itemId, setItemId] = useState("");
  const [description, setDescription] = useState("");
  const [conversionRate, setConversionRate] = useState("1");
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const isEditing = Boolean(data?.id);
  const selectedItem = useMemo(
    () => items.find((item) => String(item.id) === itemId) ?? null,
    [items, itemId]
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    let active = true;
    const loadEligibleItems = async () => {
      setIsLoadingItems(true);
      setError("");
      try {
        const allItems = [];
        let page = 1;
        let totalPages;
        let hasMorePages = true;

        while (hasMorePages) {
          const response = await itemService.getAllItems({
            page,
            limit: PAGE_SIZE,
          });
          ensureSuccess(response, "Failed to load items.");
          const payload = getPayload(response);
          const rows = getRows(response);
          allItems.push(...rows);

          if (Number.isFinite(Number(payload?.totalPages))) {
            totalPages = Number(payload.totalPages);
          }
          page += 1;
          hasMorePages =
            rows.length > 0 &&
            (totalPages !== undefined
              ? page <= totalPages
              : rows.length === PAGE_SIZE);
        }

        if (active) setItems(allItems.filter(hasDistinctUnits));
      } catch (loadError) {
        console.error("Failed to load items for unit conversions:", loadError);
        if (active) {
          setError(getErrorMessage(loadError, "Failed to load items."));
          setItems([]);
        }
      } finally {
        if (active) setIsLoadingItems(false);
      }
    };

    loadEligibleItems();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setItemId(isEditing ? String(data?.itemId ?? "") : "");
    setDescription(data?.description ?? "");
    setConversionRate(
      data?.conversionRate === undefined || data?.conversionRate === null
        ? "1"
        : String(data.conversionRate)
    );
    setError("");
  }, [data, isEditing, isOpen]);

  const closeModal = useCallback(() => {
    setError("");
    toggle();
  }, [toggle]);

  const handleSave = useCallback(
    async (event) => {
      event.preventDefault();
      setError("");

      const rate = Number(conversionRate);
      const cleanDescription = description.trim();
      if (!isEditing && (!selectedItem || !hasDistinctUnits(selectedItem))) {
        setError("Select an item with distinct allocation and consumable units.");
        return;
      }
      if (!cleanDescription) {
        setError("Conversion description is required.");
        return;
      }
      if (!Number.isFinite(rate) || rate < 0.000001) {
        setError("Conversion rate must be at least 0.000001.");
        return;
      }

      setIsSaving(true);
      try {
        const response = isEditing
          ? await itemUnitConversionService.updateItemUnitConversion(data.id, {
              description: cleanDescription,
              conversionRate: Number(rate.toFixed(6)),
            })
          : await itemUnitConversionService.createItemUnitConversion({
              itemId: Number(itemId),
              description: cleanDescription,
              conversionRate: Number(rate.toFixed(6)),
            });
        ensureSuccess(
          response,
          isEditing
            ? "Failed to update unit conversion."
            : "Failed to create unit conversion."
        );
        await handleSubmit?.();
        closeModal();
      } catch (saveError) {
        console.error("Failed to save item unit conversion:", saveError);
        setError(
          getErrorMessage(
            saveError,
            isEditing
              ? "Failed to update unit conversion."
              : "Failed to create unit conversion."
          )
        );
      } finally {
        setIsSaving(false);
      }
    },
    [
      closeModal,
      conversionRate,
      data,
      description,
      handleSubmit,
      isEditing,
      itemId,
      selectedItem,
    ]
  );

  const handleDelete = useCallback(async () => {
    if (!window.confirm(`Delete the "${data?.description}" conversion?`)) return;

    setError("");
    setIsSaving(true);
    try {
      const response = await itemUnitConversionService.deleteItemUnitConversion(
        data.id
      );
      ensureSuccess(response, "Failed to delete unit conversion.");
      await handleSubmit?.();
      closeModal();
    } catch (deleteError) {
      console.error("Failed to delete item unit conversion:", deleteError);
      setError(
        getErrorMessage(deleteError, "Failed to delete unit conversion.")
      );
    } finally {
      setIsSaving(false);
    }
  }, [closeModal, data, handleSubmit]);

  const allocationUom = isEditing
    ? data?.allocationUom
    : selectedItem?.unitOfAllocation;
  const consumableUom = isEditing
    ? data?.consumableUom
    : selectedItem?.unitOfMeasure;

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
      role="dialog"
      aria-modal={isOpen}
      aria-labelledby="itemUnitConversionEditModalTitle"
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="itemUnitConversionEditModalTitle">
              {title}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={closeModal}
            />
          </div>
          <div className="modal-body">
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <form
              id="itemUnitConversionEditForm"
              className="row g-3"
              onSubmit={handleSave}
            >
              <div className="col-md-6">
                <label htmlFor="conversionItem" className="form-label">
                  Item <span className="text-danger">*</span>
                </label>
                {isEditing ? (
                  <input
                    id="conversionItem"
                    className="form-control"
                    value={data?.itemNumber ?? ""}
                    readOnly
                    disabled
                  />
                ) : (
                  <select
                    id="conversionItem"
                    className="form-select"
                    value={itemId}
                    disabled={isLoadingItems || isSaving}
                    onChange={(event) => setItemId(event.target.value)}
                    required
                  >
                    <option value="">
                      {isLoadingItems ? "Loading eligible items..." : "Select an item"}
                    </option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.itemNumber}
                      </option>
                    ))}
                  </select>
                )}
                {!isLoadingItems && !isEditing && items.length === 0 && !error && (
                  <div className="form-text">
                    No items have distinct allocation and consumable units.
                  </div>
                )}
              </div>
              <div className="col-md-6">
                <label htmlFor="conversionDescription" className="form-label">
                  Description <span className="text-danger">*</span>
                </label>
                <input
                  id="conversionDescription"
                  type="text"
                  maxLength="255"
                  className="form-control"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="conversionAllocationUom" className="form-label">
                  Allocation UOM
                </label>
                <input
                  id="conversionAllocationUom"
                  className="form-control"
                  value={allocationUom ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="conversionConsumableUom" className="form-label">
                  Consumable UOM
                </label>
                <input
                  id="conversionConsumableUom"
                  className="form-control"
                  value={consumableUom ?? ""}
                  readOnly
                  disabled
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="conversionRate" className="form-label">
                  Conversion Rate <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text">
                    1 {allocationUom || "allocation unit"} =
                  </span>
                  <input
                    id="conversionRate"
                    type="number"
                    min="0.000001"
                    step="any"
                    className="form-control"
                    value={conversionRate}
                    onChange={(event) => setConversionRate(event.target.value)}
                    required
                  />
                  <span className="input-group-text">
                    {consumableUom || "consumable units"}
                  </span>
                </div>
                {isEditing && (
                  <div className="form-text">
                    Conversion rate cannot be changed if referenced by item intake
                    records.
                  </div>
                )}
              </div>
            </form>
          </div>
          <div className="modal-footer">
            {isEditing && (
              <button
                type="button"
                className="btn btn-outline-danger me-auto"
                onClick={handleDelete}
                disabled={isSaving}
              >
                Delete Conversion
              </button>
            )}
            <button
              type="submit"
              form="itemUnitConversionEditForm"
              className="btn btn-primary"
              disabled={
                isSaving ||
                (!isEditing && (isLoadingItems || items.length === 0))
              }
            >
              {isSaving ? "Saving..." : isEditing ? "Save Changes" : "Create Conversion"}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={closeModal}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemUnitConversionEditModal;
