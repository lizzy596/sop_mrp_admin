import { useCallback, useEffect, useState } from "react";
import useEditModal from "../shared/hooks/useEditModal";
import { DataTableCard } from "../shared/components";
import AllocationEditModal from "./AllocationEditModal";
import AllocationModal from "./AllocationModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import allocationColumns from "./allocations.table";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import allocationService from "./allocation.service";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.data?.error ||
  error?.message ||
  fallback;

const Allocations = () => {
  const role = authService.userValue?.role;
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
  } = useTableData(
    "inventory-allocations",
    allocationService.getAllAllocations
  );

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  useEffect(() => {
    if (!actionNotice) return undefined;
    const timeoutId = setTimeout(() => {
      setActionNotice("");
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [actionNotice]);

  const runTransition = useCallback(
    async (id, transition, description, pastTense) => {
      if (!window.confirm(`${description} allocation #${id}?`)) {
        return;
      }
      setActionError("");
      setActionNotice("");
      setIsTransitioning(true);
      try {
        const res = await transition(id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message ||
              res?.data?.error ||
              `Failed to ${description.toLowerCase()} allocation.`
          );
        }
        await refetch();
        setActionNotice(`Allocation #${id} ${pastTense}.`);
      } catch (error) {
        console.error(
          `Failed to ${description.toLowerCase()} allocation:`,
          error
        );
        setActionError(
          getErrorMessage(
            error,
            `Failed to ${description.toLowerCase()} allocation.`
          )
        );
      } finally {
        setIsTransitioning(false);
      }
    },
    [refetch]
  );

  const returnAllocationById = useCallback(
    (id) =>
      runTransition(id, allocationService.returnAllocation, "Return", "returned"),
    [runTransition]
  );
  const cancelAllocationById = useCallback(
    (id) =>
      runTransition(id, allocationService.cancelAllocation, "Cancel", "cancelled"),
    [runTransition]
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { isEditOpen, setIsEditOpen } = useEditModal();

  const handleRefreshQuery = useCallback(async () => {
    setActionError("");
    await refetch();
    setActionNotice("Allocation created.");
  }, [refetch]);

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
      <div className="container-fluid px-2 px-sm-3 px-md-4 mt-3 mt-md-5 min-w-0">
        <div className="row">
          <div className="col-12 col-xl-11 min-w-0">
            {actionError && (
              <div className="alert alert-danger" role="alert">
                {actionError}
              </div>
            )}
            {actionNotice && (
              <div className="alert alert-success" role="status">
                {actionNotice}
              </div>
            )}
            <DataTableCard
              title={"Inventory Allocations"}
              columns={allocationColumns(
                setSelectedItem,
                returnAllocationById,
                cancelAllocationById,
                isTransitioning
              )}
            />
            {(role === "admin" ||
              role === "systemAdmin" ||
              role === "support") && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setActionError("");
                      setActionNotice("");
                      setIsEditOpen(true);
                    }}
                  >
                    Add Allocation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <AllocationModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={"Allocation"}
        />

        <AllocationEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={null}
          handleSubmit={handleRefreshQuery}
          title={"Add Allocation"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Allocations;
