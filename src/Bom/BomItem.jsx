import React, { useState, useEffect, useRef } from "react";
import { useQuery } from "react-query";
import useDebounce from "../shared/hooks/useDebounce";
import itemService from "../Item/item.service";

const extractItemsList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const getItemUom = (item) =>
  item?.unitOfMeasure ?? item?.unit_of_measure ?? item?.uom ?? "";
const getTrackedBy = (item) =>
  String(item?.trackedBy ?? item?.tracked_by ?? "UNTRACKED").toUpperCase();

const BomItem = ({ data, isEditable, onChange, onRemove }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(data?.childItemNumber ?? "");
  const [debouncedSearch, setDebouncedSearch] = useDebounce(300, "");
  const blurTimeoutRef = useRef(null);

  const isDisabled = !isEditable || Boolean(data?.isExisting);
  const uom = getItemUom(data);
  const trackedBy = getTrackedBy(data);

  useEffect(() => {
    setSearchTerm(data?.childItemNumber ?? "");
  }, [data?.childItemNumber]);

  useEffect(() => {
    setDebouncedSearch(searchTerm.trim());
  }, [searchTerm, setDebouncedSearch]);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  const { data: queryResponse, isFetching } = useQuery(
    ["bomChildItemSearch", debouncedSearch],
    () =>
      itemService.getAllItems({
        page: 1,
        limit: 10,
        search: debouncedSearch.toLowerCase(),
        sortBy: "itemNumber",
        sortDir: "asc",
      }),
    {
      enabled: !isDisabled && isOpen && debouncedSearch.length > 0,
      keepPreviousData: true,
      staleTime: 30 * 1000,
    }
  );

  const suggestions = debouncedSearch
    ? extractItemsList(queryResponse).filter((item) =>
        String(item?.itemNumber ?? "")
          .toLowerCase()
          .includes(debouncedSearch.toLowerCase())
      )
    : [];

  const handleInputChange = (e) => {
    const nextValue = e.target.value;
    setSearchTerm(nextValue);
    setIsOpen(true);

    if (typeof onChange === "function") {
      onChange(data.id, {
        childItemNumber: nextValue,
        childItemId: "",
        unitOfMeasure: "",
        trackedBy: "UNTRACKED",
        requireUserSpecifiedTracking: false,
      });
    }
  };

  const handleSelectSuggestion = (item) => {
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
    }
    const selectedNumber = item.itemNumber ?? "";
    const selectedUom = getItemUom(item);
    setSearchTerm(selectedNumber);
    setIsOpen(false);

    if (typeof onChange === "function") {
      onChange(data.id, {
        childItemNumber: selectedNumber,
        childItemId: item.id,
        unitOfMeasure: selectedUom,
        trackedBy: getTrackedBy(item),
        requireUserSpecifiedTracking: false,
      });
    }
  };

  const handleInputBlur = () => {
    blurTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  return (
    <div className="card card-body mb-2 bg-light">
      <div className="row g-3 align-items-center">
        <div className="col-md-5 position-relative">
          <label className="form-label">Child Item Number</label>
          <input
            type="text"
            className="form-control"
            autoComplete="off"
            value={searchTerm}
            onChange={handleInputChange}
            onFocus={() => setIsOpen(true)}
            onBlur={handleInputBlur}
            placeholder="Type e.g. rm-sa..."
            disabled={isDisabled}
          />

          {isOpen && debouncedSearch.length > 0 && (
            <ul
              className="list-group position-absolute w-100 shadow-sm"
              style={{ zIndex: 1050, maxHeight: "200px", overflowY: "auto" }}
            >
              {isFetching && suggestions.length === 0 ? (
                <li className="list-group-item text-muted py-2">
                  Searching...
                </li>
              ) : suggestions.length > 0 ? (
                suggestions.map((item) => {
                  const itemUom = getItemUom(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="list-group-item list-group-item-action py-2 text-start"
                      onMouseDown={() => handleSelectSuggestion(item)}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="fw-semibold">{item.itemNumber}</span>
                        {itemUom && (
                          <span className="badge bg-secondary">{itemUom}</span>
                        )}
                      </div>
                      {item.description && (
                        <small className="text-muted d-block">
                          {item.description}
                        </small>
                      )}
                    </button>
                  );
                })
              ) : (
                <li className="list-group-item text-muted py-2">
                  No matching items
                </li>
              )}
            </ul>
          )}
        </div>

        <div className="col-md-5">
          <label className="form-label">Quantity</label>
          <div className="input-group">
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              value={data?.quantity ?? ""}
              onChange={(e) => {
                if (!isEditable || typeof onChange !== "function") return;
                onChange(data.id, { quantity: e.target.value });
              }}
              placeholder="Quantity"
              disabled={!isEditable}
            />
            <span className="input-group-text">{uom || "UOM"}</span>
          </div>
        </div>

        {(trackedBy === "LOT" || trackedBy === "SERIAL") && (
          <div className="col-12">
            <div className="form-check">
              <input
                id={`require-user-tracking-${data.id}`}
                type="checkbox"
                className="form-check-input"
                disabled={!isEditable}
                checked={Boolean(data?.requireUserSpecifiedTracking)}
                onChange={(e) =>
                  onChange?.(data.id, {
                    requireUserSpecifiedTracking: e.target.checked,
                  })
                }
              />
              <label
                className="form-check-label"
                htmlFor={`require-user-tracking-${data.id}`}
              >
                Require the user to select {trackedBy.toLowerCase()} number(s)
                when starting a work order
              </label>
            </div>
          </div>
        )}

        {isEditable && (
          <div className="col-md-2 d-flex align-items-end mt-4">
            <button
              type="button"
              className="btn btn-outline-danger w-100"
              onClick={() => {
                if (typeof onRemove === "function") {
                  onRemove(data.id);
                }
              }}
            >
              <i className="bi bi-trash"></i>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BomItem;