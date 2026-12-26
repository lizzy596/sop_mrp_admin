import React, { useCallback, useEffect, useMemo, useState } from "react";
import itemService from "../Item/item.service";
import itemUnitConversionService from "./itemUnitConversion.service";

const getList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const ensureSuccess = (response, fallback) => {
  if (response?.isError) {
    throw new Error(response?.data?.message || fallback);
  }
  return response;
};

const ItemUnitConversions = () => {
  const [items, setItems] = useState([]);
  const [itemId, setItemId] = useState("");
  const [conversions, setConversions] = useState([]);
  const [conversionRates, setConversionRates] = useState({});
  const [conversionDescriptions, setConversionDescriptions] = useState({});
  const [description, setDescription] = useState("");
  const [conversionRate, setConversionRate] = useState("1");
  const [isLoadingItems, setIsLoadingItems] = useState(true);
  const [isLoadingConversions, setIsLoadingConversions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedItem = useMemo(
    () => items.find((item) => String(item?.id) === itemId) || null,
    [items, itemId]
  );
  const accountingUom = selectedItem?.unitOfAccounting;
  const consumableUom = selectedItem?.unitOfMeasure;
  const requiresConversion =
    Boolean(accountingUom) && accountingUom !== consumableUom;

  const loadConversions = useCallback(async (selectedItemId) => {
    if (!selectedItemId) {
      setConversions([]);
      setConversionRates({});
      setConversionDescriptions({});
      return true;
    }
    setIsLoadingConversions(true);
    setConversions([]);
    setConversionRates({});
    setConversionDescriptions({});
    try {
      const response =
        await itemUnitConversionService.getItemUnitConversions(selectedItemId);
      ensureSuccess(response, "Failed to load unit conversions.");
      const list = getList(response);
      setConversions(list);
      setConversionRates(
        Object.fromEntries(
          list.map((conversion) => [
            conversion.id,
            String(conversion.conversionRate ?? ""),
          ])
        )
      );
      setConversionDescriptions(
        Object.fromEntries(
          list.map((conversion) => [
            conversion.id,
            String(conversion.description ?? ""),
          ])
        )
      );
      return true;
    } catch (loadError) {
      console.error("Failed to load item unit conversions:", loadError);
      setError(getErrorMessage(loadError, "Failed to load unit conversions."));
      setConversions([]);
      setConversionRates({});
      setConversionDescriptions({});
      return false;
    } finally {
      setIsLoadingConversions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadItems = async () => {
      setIsLoadingItems(true);
      try {
        const response = await itemService.getAllItems({ page: 1, limit: 1000 });
        ensureSuccess(response, "Failed to load items.");
        if (active) setItems(getList(response));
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
    loadItems();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setError("");
    setNotice("");
    setDescription("");
    setConversionRate("1");
    loadConversions(itemId);
  }, [itemId, loadConversions]);

  const handleCreate = useCallback(async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    const rate = Number(conversionRate);
    const cleanDescription = description.trim();
    if (!itemId || !requiresConversion) {
      setError("Select an item with distinct accounting and consumable units.");
      return;
    }
    if (!cleanDescription) {
      setError("Conversion description is required.");
      return;
    }
    if (!Number.isFinite(rate) || rate <= 0) {
      setError("Conversion rate must be greater than 0.");
      return;
    }
    setIsSaving(true);
    try {
      const response = await itemUnitConversionService.createItemUnitConversion({
        itemId: Number(itemId),
        description: cleanDescription,
        conversionRate: Number(rate.toFixed(6)),
      });
      ensureSuccess(response, "Failed to create unit conversion.");
      const refreshed = await loadConversions(itemId);
      setDescription("");
      setConversionRate("1");
      if (refreshed) setNotice("Unit conversion created.");
    } catch (saveError) {
      console.error("Failed to create item unit conversion:", saveError);
      setError(getErrorMessage(saveError, "Failed to create unit conversion."));
    } finally {
      setIsSaving(false);
    }
  }, [conversionRate, description, itemId, loadConversions, requiresConversion]);

  const handleUpdate = useCallback(async (conversion) => {
    const rate = Number(conversionRates[conversion.id]);
    const cleanDescription = String(
      conversionDescriptions[conversion.id] ?? ""
    ).trim();
    if (!cleanDescription) {
      setError("Conversion description is required.");
      return;
    }
    if (!Number.isFinite(rate) || rate <= 0) {
      setError("Conversion rate must be greater than 0.");
      return;
    }
    setError("");
    setNotice("");
    setIsSaving(true);
    try {
      const response = await itemUnitConversionService.updateItemUnitConversion(
        conversion.id,
        { description: cleanDescription, conversionRate: Number(rate.toFixed(6)) }
      );
      ensureSuccess(response, "Failed to update unit conversion.");
      if (await loadConversions(itemId)) setNotice("Unit conversion updated.");
    } catch (saveError) {
      console.error("Failed to update item unit conversion:", saveError);
      setError(getErrorMessage(saveError, "Failed to update unit conversion."));
    } finally {
      setIsSaving(false);
    }
  }, [conversionDescriptions, conversionRates, itemId, loadConversions]);

  const handleDelete = useCallback(async (conversion) => {
    if (!window.confirm(`Delete the "${conversion.description}" conversion?`)) {
      return;
    }
    setError("");
    setNotice("");
    setIsSaving(true);
    try {
      const response =
        await itemUnitConversionService.deleteItemUnitConversion(conversion.id);
      ensureSuccess(response, "Failed to delete unit conversion.");
      if (await loadConversions(itemId)) setNotice("Unit conversion deleted.");
    } catch (deleteError) {
      console.error("Failed to delete item unit conversion:", deleteError);
      setError(getErrorMessage(deleteError, "Failed to delete unit conversion."));
    } finally {
      setIsSaving(false);
    }
  }, [itemId, loadConversions]);

  return (
    <div className="container-fluid px-2 px-sm-3 px-md-4 mt-3 mt-md-5">
      <div className="row">
        <div className="col-12 col-xl-11">
          <section className="card">
            <div className="card-header">
              <h5 className="mb-0">Item Unit Conversions</h5>
            </div>
            <div className="card-body">
              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              {notice && <div className="alert alert-success" role="status">{notice}</div>}

              <div className="mb-4">
                <label htmlFor="conversionItemId" className="form-label">Item</label>
                <select
                  id="conversionItemId"
                  className="form-select"
                  value={itemId}
                  disabled={isLoadingItems}
                  onChange={(event) => setItemId(event.target.value)}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select an item"}
                  </option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber} ({item.unitOfAccounting || "No accounting UOM"} to {item.unitOfMeasure || "No consumable UOM"})
                    </option>
                  ))}
                </select>
              </div>

              {selectedItem && (
                <>
                  {!requiresConversion ? (
                    <p className="alert alert-info">
                      This item does not have distinct accounting and consumable units, so it
                      does not need a conversion.
                    </p>
                  ) : (
                    <>
                      <p className="text-muted">
                        Conversions are defined as 1 {accountingUom} = X {consumableUom}.
                        Add separate descriptions for different packages or quantities.
                      </p>
                      <h6>Configured conversions</h6>
                      {isLoadingConversions ? (
                        <p className="text-muted">Loading conversions...</p>
                      ) : conversions.length === 0 ? (
                        <p className="text-muted">No unit conversions configured.</p>
                      ) : (
                        <div className="table-responsive mb-4">
                          <table className="table align-middle">
                            <thead>
                              <tr>
                                <th>Description</th>
                                <th>Conversion</th>
                                <th style={{ width: "180px" }}>Rate (in {consumableUom})</th>
                                <th style={{ width: "170px" }}>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {conversions.map((conversion) => (
                                <tr key={conversion.id}>
                                  <td>
                                    <input
                                      type="text"
                                      maxLength="255"
                                      className="form-control"
                                      aria-label={`Description for conversion ${conversion.id}`}
                                      value={conversionDescriptions[conversion.id] ?? ""}
                                      onChange={(event) =>
                                        setConversionDescriptions((current) => ({
                                          ...current,
                                          [conversion.id]: event.target.value,
                                        }))
                                      }
                                    />
                                  </td>
                                  <td>1 {accountingUom} =</td>
                                  <td>
                                    <input
                                      type="number"
                                      min="0.000001"
                                      step="any"
                                      className="form-control"
                                      aria-label={`Consumable units per ${accountingUom} for ${conversion.description}`}
                                      value={conversionRates[conversion.id] ?? ""}
                                      onChange={(event) =>
                                        setConversionRates((current) => ({
                                          ...current,
                                          [conversion.id]: event.target.value,
                                        }))
                                      }
                                    />
                                  </td>
                                  <td>
                                    <span className="me-2">{consumableUom}</span>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-2"
                                      disabled={isSaving}
                                      onClick={() => handleUpdate(conversion)}
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      disabled={isSaving}
                                      onClick={() => handleDelete(conversion)}
                                    >
                                      Delete
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <h6>Add a conversion</h6>
                      <form className="row g-3 align-items-end" onSubmit={handleCreate}>
                        <div className="col-md-5">
                          <label htmlFor="conversionDescription" className="form-label">
                            Description
                          </label>
                          <input
                            id="conversionDescription"
                            type="text"
                            maxLength="255"
                            className="form-control"
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            placeholder="e.g. Standard glue tube"
                            required
                          />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="conversionRate" className="form-label">
                            Consumable units per {accountingUom}
                          </label>
                          <div className="input-group">
                            <span className="input-group-text">1 {accountingUom} =</span>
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
                            <span className="input-group-text">{consumableUom}</span>
                          </div>
                        </div>
                        <div className="col-md-3">
                          <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={isSaving || isLoadingConversions}
                          >
                            Create conversion
                          </button>
                        </div>
                      </form>
                    </>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ItemUnitConversions;
