import React, { useCallback } from "react";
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

const ItemIntakeView = () => {
  const { role } = authService.userValue || {};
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

  const deleteById = useCallback(
    async (id) => {
      try {
        await itemIntakeService.deleteItemIntake(id);
        refetch();
      } catch (error) {
        console.error("Failed to delete item intake:", error);
      }
    },
    [refetch]
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();

  const handleRefreshQuery = useCallback(() => {
    refetch();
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
      <div className="container p-0 ms-5 mt-5">
        <div className="row">
          <div className="col-11">
            <DataTableCard
              title={"Item Intake"}
              columns={itemIntakeColumns(
                setSelectedItem,
                deleteById,
                setSelectedEditItem,
                setIsEditOpen
              )}
            />
            {(role === "admin" || role === "systemAdmin" || role === "support") && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedEditItem(null);
                      setIsEditOpen(true);
                    }}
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
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={"Item Intake"}
        />

        <ItemIntakeEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? "Edit Item Intake" : "Add Item Intake"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default ItemIntakeView;