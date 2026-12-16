import React, { useCallback } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import ItemEditModal from './ItemEditModal';
import ItemModal from './ItemModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import itemColumns from './items.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import itemService from './item.service';

const Items = () => {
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
  } = useTableData('items', itemService.getAllItems);

  const deleteById = useCallback(
    async (id) => {
      try {
        await itemService.deleteItem(id);
        refetch();
      } catch (error) {
        console.error('Failed to delete item:', error);
      }
    },
    [refetch]
  );

  const updateItemById = useCallback(
    async (id, update) => {
      try {
        await itemService.updateItem(id, update);
        refetch();
      } catch (error) {
        console.error('Failed to update item:', error);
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
              title={'Items'}
              columns={itemColumns(
                setSelectedItem,
                deleteById,
                updateItemById,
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
                    Add Item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <ItemModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={'Item'}
        />

        <ItemEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit Item' : 'Add Item'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Items;