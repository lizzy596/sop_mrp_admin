import React, { useCallback } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import AllocationEditModal from './AllocationEditModal';
import AllocationModal from './AllocationModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import allocationColumns from './allocations.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import allocationService from './allocation.service';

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
  } = useTableData('inventory-allocations', allocationService.getAllAllocations);

  const deleteById = useCallback(
    async (id) => {
      try {
        await allocationService.deleteAllocation(id);
        refetch();
      } catch (error) {
        console.error('Failed to delete allocation:', error);
      }
    },
    [refetch]
  );

  const updateAllocationById = useCallback(
    async (id, update) => {
      try {
        await allocationService.updateAllocation(id, update);
        refetch();
      } catch (error) {
        console.error('Failed to update allocation:', error);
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
      <div className="container-fluid px-2 px-sm-3 px-md-4 mt-3 mt-md-5 min-w-0">
        <div className="row">
          <div className="col-12 col-xl-11 min-w-0">
            <DataTableCard
              title={'Inventory Allocations'}
              columns={allocationColumns(
                setSelectedItem,
                deleteById,
                updateAllocationById,
                setSelectedEditItem,
                setIsEditOpen
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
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
          title={'Allocation'}
        />

        <AllocationEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit Allocation' : 'Add Allocation'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Allocations;