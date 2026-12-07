import React, { useCallback, useState } from "react";
import { DataTableCard } from "../../shared/components";
import useDataModal from "../../shared/hooks/useDataModal";
import useTableData from "../../shared/hooks/useTableData";
import { SearchDataProvider } from "../../shared/context/search-context";
import fulfillmentIssueColumns from "./fulfillmentIssue.table";
import fulfillmentIssueService from "./fulfillmentIssue.service";

const FulfillmentIssues = () => {
  const [resolvedFilter, setResolvedFilter] = useState("");
  const [workOrderFilter, setWorkOrderFilter] = useState("");

  const fetchIssues = useCallback(
    (params) => {
      const requestParams = { ...params };
      if (resolvedFilter !== "") {
        requestParams.resolved = resolvedFilter;
      }
      if (workOrderFilter !== "") {
        requestParams.workOrderId = workOrderFilter;
      }
      return fulfillmentIssueService.getAllFulfillmentIssues(requestParams);
    },
    [resolvedFilter, workOrderFilter]
  );

  const {
    data,
    page,
    setPage,
    limit,
    setLimit,
    isLoading,
    setSortBy,
    search,
    setSearch,
    refetch,
  } = useTableData("fulfillment-issues", fetchIssues);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();

  const getIssueDetails = useCallback(
    async (id) => {
      try {
        const res = await fulfillmentIssueService.getFulfillmentIssueById(id);
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch {
        return;
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const resolveIssueById = useCallback(
    async (id) => {
      try {
        await fulfillmentIssueService.resolveFulfillmentIssue(id);
        refetch();
      } catch {
        return;
      }
    },
    [refetch]
  );

  const handleFilterByWorkOrder = useCallback(
    (workOrderId) => {
      setWorkOrderFilter(String(workOrderId));
      setPage(0);
    },
    [setPage]
  );

  const clearFilters = () => {
    setResolvedFilter("");
    setWorkOrderFilter("");
    setPage(0);
  };

  return (
    <SearchDataProvider
      value={{
        data,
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
            <select
              className="form-select w-auto"
              aria-label="Filter by resolution status"
              value={resolvedFilter}
              onChange={(e) => {
                setResolvedFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All Statuses</option>
              <option value="false">Open Issues</option>
              <option value="true">Resolved Issues</option>
            </select>

            <input
              type="number"
              className="form-control w-auto"
              placeholder="Work Order ID"
              aria-label="Filter by Work Order ID"
              value={workOrderFilter}
              onChange={(e) => {
                setWorkOrderFilter(e.target.value);
                setPage(0);
              }}
            />

            {(resolvedFilter !== "" || workOrderFilter !== "") && (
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
              title="Fulfillment Issues"
              columns={fulfillmentIssueColumns(
                getIssueDetails,
                resolveIssueById,
                handleFilterByWorkOrder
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
                    Fulfillment Issue #{selectedItem.id}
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
                    <strong>Work Order ID:</strong> {selectedItem.workOrderId}
                  </p>
                  <p>
                    <strong>Item:</strong>{" "}
                    {selectedItem.itemNumber || `Item #${selectedItem.itemId}`}
                  </p>
                  <p>
                    <strong>Shortage Quantity:</strong>{" "}
                    {selectedItem.shortageQuantity}
                  </p>
                  <p>
                    <strong>Status:</strong>{" "}
                    {selectedItem.resolvedAt ? "Resolved" : "Open"}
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

export default FulfillmentIssues;