import React, { useCallback } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import BomEditModal from './BomEditModal';
import BomModal from './BomModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import bomColumns from './boms.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import bomService from './bom.service';

const Boms = () => {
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
  } = useTableData('boms', bomService.getAllBoms);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const {
    selectedEditItem,
    setSelectedEditItem,
    isEditOpen,
    setIsEditOpen,
  } = useEditModal();

  const getBomDetails = useCallback(
    async (id) => {
      try {
        const res = await bomService.getBomById(id);
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (error) {
        console.error('Failed to load BOM details:', error);
      }
    },
    [setSelectedItem, setIsOpen]
  );

  const editBomDetails = useCallback(
    async (id) => {
      try {
        const res = await bomService.getBomById(id);
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (error) {
        console.error('Failed to load BOM for editing:', error);
      }
    },
    [setSelectedEditItem, setIsEditOpen]
  );

  const deleteById = useCallback(
    async (id) => {
      try {
        await bomService.deleteBom(id);
        await refetch();
      } catch (error) {
        console.error('Failed to delete BOM:', error);
      }
    },
    [refetch]
  );

  const updateBomById = useCallback(
    async (id, update) => {
      try {
        await bomService.updateBom(id, update);
        await refetch();
      } catch (error) {
        console.error('Failed to update BOM:', error);
      }
    },
    [refetch]
  );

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
      <div className="container-fluid px-1 px-sm-2 mt-2 mt-md-3 min-w-0">
        <div className="row g-0">
          <div className="col-12 min-w-0">
            <DataTableCard
              title={'Boms'}
              columns={bomColumns(
                getBomDetails,
                deleteById,
                updateBomById,
                editBomDetails
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
              <div className="row mt-3">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedEditItem(null);
                      setIsEditOpen(true);
                    }}
                  >
                    Add Bom
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <BomModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={'Bom'}
        />

        <BomEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit Bom' : 'Add Bom'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Boms;