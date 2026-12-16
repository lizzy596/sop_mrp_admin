import React, { useCallback, useMemo, useState } from "react";
import useEditModal from "../shared/hooks/useEditModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import { DataTableCard } from "../shared/components";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import itemIntakeService from "./itemIntake.service";
import itemIntakeColumns from "./itemIntake.table";
import ItemIntakeModal from "./ItemIntakeModal";
import ItemIntakeEditModal from "./ItemIntakeEditModal";

const ALLOWED_MANAGE_ROLES = new Set(["admin", "systemAdmin", "support"]);

const ItemIntakeView = () => {
  const { role } = authService.userValue || {};
  const canManageIntakes = ALLOWED_MANAGE_ROLES.has(role);
  const [actionError, setActionError] = useState(null);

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
  } = useTableData("item_intake", itemIntakeService.getAllItemIntakes);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const {
    selectedEditItem,
    setSelectedEditItem,
    isEditOpen,
    setIsEditOpen,
  } = useEditModal();

  const handleToggleViewModal = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, [setIsOpen]);

  const handleToggleEditModal = useCallback(() => {
    setIsEditOpen((prev) => !prev);
  }, [setIsEditOpen]);

  const handleOpenCreateModal = useCallback(() => {
    setActionError(null);
    setSelectedEditItem(null);
    setIsEditOpen(true);
  }, [setSelectedEditItem, setIsEditOpen]);

  const deleteById = useCallback(
    async (id) => {
      setActionError(null);
      try {
        const res = await itemIntakeService.deleteItemIntake(id);
        if (res?.isError) {
          setActionError(res?.data?.message || "Failed to delete item intake.");
          return;
        }
        await refetch();
      } catch (error) {
        console.error("Failed to delete item intake:", error);
        setActionError(error?.message || "Failed to delete item intake.");
      }
    },
    [refetch]
  );

  const handleRefreshQuery = useCallback(() => {
    setActionError(null);
    refetch();
  }, [refetch]);

  const tableColumns = useMemo(
    () =>
      itemIntakeColumns(
        setSelectedItem,
        deleteById,
        setSelectedEditItem,
        setIsEditOpen
      ),
    [setSelectedItem, deleteById, setSelectedEditItem, setIsEditOpen]
  );

  const searchContextValue = useMemo(
    () => ({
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
    }),
    [data, limit, setLimit, page, setPage, isLoading, setSortBy, search, setSearch]
  );

  return (
    <SearchDataProvider value={searchContextValue}>
      <div className="container-fluid px-1 px-sm-2 mt-2 mt-md-3 min-w-0">
        <div className="row g-0">
          <div className="col-12 min-w-0">
            {actionError && (
              <div
                className="alert alert-danger alert-dismissible fade show mb-3"
                role="alert"
              >
                {actionError}
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setActionError(null)}
                ></button>
              </div>
            )}

            <DataTableCard title={"Item Intake"} columns={tableColumns} />

            {canManageIntakes && (
              <div className="row mt-3">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleOpenCreateModal}
                  >
                    Add Item Intake
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <ItemIntakeModal
          isOpen={isOpen}
          toggle={handleToggleViewModal}
          data={selectedItem}
          title={"Item Intake"}
        />

        <ItemIntakeEditModal
          isOpen={isEditOpen}
          toggle={handleToggleEditModal}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? "Edit Item Intake" : "Add Item Intake"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default ItemIntakeView;