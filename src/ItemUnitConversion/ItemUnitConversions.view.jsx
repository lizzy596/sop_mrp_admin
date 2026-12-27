import { useCallback, useState } from "react";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import ItemUnitConversionEditModal from "./ItemUnitConversionEditModal";
import ItemUnitConversionModal from "./ItemUnitConversionModal";
import itemUnitConversionColumns from "./itemUnitConversions.table";
import itemUnitConversionService from "./itemUnitConversion.service";

const ItemUnitConversions = () => {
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
    "itemUnitConversions",
    itemUnitConversionService.getAllItemUnitConversions
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const {
    selectedEditItem,
    setSelectedEditItem,
    isEditOpen,
    setIsEditOpen,
  } = useEditModal();

  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  const refreshConversions = useCallback(() => refetch(), [refetch]);

  const deleteConversion = useCallback(
    async (conversion) => {
      if (
        !window.confirm(
          `Delete the "${conversion.description}" conversion for ${conversion.itemNumber}?`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsDeleting(true);
      try {
        const response =
          await itemUnitConversionService.deleteItemUnitConversion(
            conversion.id
          );
        if (response?.isError) {
          throw new Error(
            response?.data?.message || "Failed to delete unit conversion."
          );
        }

        const refreshed = await refreshConversions();
        const totalPages = Number(refreshed?.data?.totalPages);
        if (Number.isFinite(totalPages) && page > totalPages) {
          setPage(Math.max(totalPages, 1));
        }
        setActionNotice("Unit conversion deleted.");
      } catch (error) {
        console.error("Failed to delete item unit conversion:", error);
        setActionError(
          error?.response?.data?.message ||
            error?.data?.message ||
            error?.message ||
            "Failed to delete unit conversion."
        );
      } finally {
        setIsDeleting(false);
      }
    },
    [page, refreshConversions, setPage]
  );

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
              title="Item Unit Conversions"
              columns={itemUnitConversionColumns(
                setSelectedItem,
                setSelectedEditItem,
                deleteConversion,
                isDeleting
              )}
            />
            <div className="row mt-4">
              <div className="col">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setSelectedEditItem(null);
                    setIsEditOpen(true);
                  }}
                >
                  Create Conversion
                </button>
              </div>
            </div>
          </div>
        </div>

        <ItemUnitConversionModal
          isOpen={isOpen}
          toggle={() => setIsOpen((previous) => !previous)}
          data={selectedItem}
        />

        <ItemUnitConversionEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((previous) => !previous)}
          data={selectedEditItem}
          handleSubmit={refreshConversions}
          title={selectedEditItem ? "Edit Conversion" : "Create Conversion"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default ItemUnitConversions;
