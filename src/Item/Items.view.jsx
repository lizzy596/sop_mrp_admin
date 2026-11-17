import React, { useCallback, useState } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import ItemEditModal from './ItemEditModal';
import ItemModal from './ItemModal';
import AddItemtoBomModal from './AddItemtoBomModal'; // Import your new modal
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import itemColumns from './items.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import itemService from './item.service';
import bomService from '../Bom/bom.service'; // Import bomService to fetch available BOMs

const Items = () => {
  const { role } = authService.userValue;
  const {
    data,
    page,
    setPage,
    limit,
    setLimit,
    isLoading,
    setSortBy,
    sortBy,
    search,
    setSearch,
    refetch
  } = useTableData('items', itemService.getAllItems);

  const deleteById = useCallback(async (id) => {
    try {
      await itemService.deleteItem(id);
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const updateItemById = useCallback(async (id, update) => {
    try {
      await itemService.updateItem(id, update);
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();

  // State for AddItemtoBomModal
  const [isAddBomModalOpen, setIsAddBomModalOpen] = useState(false);
  const [selectedBom, setSelectedBom] = useState(null);

  const openAddBomModal = async (row) => {
    try {
            console.log('get bom by bom id', row.id)
      // Fetch available parent BOM products from server for the dropdown
      const res = await bomService.getBomByItemId(row.id); 

      console.log('what was retreived', res)
      setSelectedBom(res.data || res);
    } catch (err) {
      console.error("Failed to load BOM list", err);
     // setAvailableBoms([]);
    }
    setIsAddBomModalOpen(true);
  };

  const handleRefreshQuery = async () => {
    refetch();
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
        <div className="row">
          <div className="col-11">
            <DataTableCard
              title={'Items'}
              columns={itemColumns(
                setSelectedItem,
                deleteById,
                updateItemById,
                setSelectedEditItem,
                setIsEditOpen,
                openAddBomModal // Pass open handler to columns
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
              <div className="row mt-4">
                <div className="col">
                  <button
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
          toggle={() => setIsOpen((isOpen) => !isOpen)}
          data={selectedItem}
          title={'Item'}
        />

        <ItemEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((isEditOpen) => !isEditOpen)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit Item' : 'Add Item'}
        />

        {/* Add Item to BOM Modal */}
        <AddItemtoBomModal
          isOpen={isAddBomModalOpen}
          toggle={() => setIsAddBomModalOpen(!isAddBomModalOpen)}
          bomDetails={selectedBom}
          handleSubmit={handleRefreshQuery}
         

        />
      </div>
    </SearchDataProvider>
  );
};

export default Items;