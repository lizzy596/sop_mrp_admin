import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import { SearchDataProvider } from "../shared/context/search-context";
import lowStockAlertColumns from "./lowStockAlerts.table";
import lowStockAlertService from "./lowStockAlert.service";

const LowStockAlerts = () => {
  const [rawAlerts, setRawAlerts] = useState([]);
  const [openOnly, setOpenOnly] = useState(false);
  const [itemFilter, setItemFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState("createdAt");
  const [isLoading, setIsLoading] = useState(false);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();

  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await lowStockAlertService.getAllLowStockAlerts({
        openOnly: openOnly || undefined,
      });
      const payload = res?.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.content)
          ? payload.content
          : [];
      setRawAlerts(list);
    } catch {
      setRawAlerts([]);
    } finally {
      setIsLoading(false);
    }
  }, [openOnly]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = rawAlerts.filter((alert) => {
      if (itemFilter !== "" && String(alert?.itemId) !== String(itemFilter)) {
        return false;
      }
      if (!query) return true;
      const haystacks = [
        alert?.id,
        alert?.itemId,
        alert?.itemNumber,
        alert?.itemName,
        alert?.notes,
        alert?.resolvedAt ? "resolved" : "open",
      ];
      return haystacks.some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(query)
      );
    });

    if (!sortBy) return filtered;

    return [...filtered].sort((a, b) => {
      const aVal = a?.[sortBy] ?? "";
      const bVal = b?.[sortBy] ?? "";
      return String(aVal).localeCompare(String(bVal), undefined, {
        numeric: true,
      });
    });
  }, [rawAlerts, itemFilter, search, sortBy]);

  const paginatedData = useMemo(() => {
    const start = page * limit;
    return filteredAndSorted.slice(start, start + limit);
  }, [filteredAndSorted, page, limit]);

  const getAlertDetails = useCallback(
    (alert) => {
      setSelectedItem(alert);
      setIsOpen(true);
    },
    [setIsOpen, setSelectedItem]
  );

  const resolveAlertById = useCallback(
    async (id) => {
      try {
        await lowStockAlertService.resolveLowStockAlert(id);
        fetchAlerts();
      } catch {
        return;
      }
    },
    [fetchAlerts]
  );

  const handleFilterByItem = useCallback((itemId) => {
    setItemFilter(String(itemId));
    setPage(0);
  }, []);

  const clearFilters = () => {
    setOpenOnly(false);
    setItemFilter("");
    setSearch("");
    setPage(0);
  };

  return (
    <SearchDataProvider
      value={{
        data: paginatedData,
        totalRows: filteredAndSorted.length,
        limit,
        setLimit,
        page,
        setPage,
        isLoading,
        setSortBy,
        search,
        setSearch,
        isSearch: true,
      }}
    >
      <div className="container p-0 ms-5 mt-5">
        <div className="row mb-3">
          <div className="col-11 d-flex flex-wrap gap-2 align-items-center">
            <div className="form-check ms-1">
              <input
                id="openOnlyCheckbox"
                type="checkbox"
                className="form-check-input"
                checked={openOnly}
                onChange={(e) => {
                  setOpenOnly(e.target.checked);
                  setPage(0);
                }}
              />
              <label htmlFor="openOnlyCheckbox" className="form-check-label">
                Open alerts only
              </label>
            </div>

            <input
              type="number"
              className="form-control w-auto"
              placeholder="Filter by Item ID"
              aria-label="Filter by Item ID"
              value={itemFilter}
              onChange={(e) => {
                setItemFilter(e.target.value);
                setPage(0);
              }}
            />

            {(openOnly || itemFilter !== "" || search !== "") && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        <div className="row">
          <div className="col-11">
            <DataTableCard
              title="Low Stock Alerts"
              columns={lowStockAlertColumns(
                getAlertDetails,
                resolveAlertById,
                handleFilterByItem
              )}
            />
          </div>
        </div>

        {isOpen && selectedItem && (
          <div className="modal fade show d-block" tabIndex="-1" role="dialog">
            <div className="modal-dialog" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    Low Stock Alert #{selectedItem.id}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setIsOpen(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  <p>
                    <strong>Item ID:</strong> {selectedItem.itemId}
                  </p>
                  <p>
                    <strong>Status:</strong>{" "}
                    {selectedItem.resolvedAt ? "Resolved" : "Open"}
                  </p>
                  <p>
                    <strong>Created At:</strong>{" "}
                    {selectedItem.createdAt
                      ? new Date(selectedItem.createdAt).toLocaleString()
                      : "—"}
                  </p>
                  <p>
                    <strong>Resolved At:</strong>{" "}
                    {selectedItem.resolvedAt
                      ? new Date(selectedItem.resolvedAt).toLocaleString()
                      : "—"}
                  </p>
                  <p>
                    <strong>Notes:</strong> {selectedItem.notes || "No notes"}
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </SearchDataProvider>
  );
};

export default LowStockAlerts;