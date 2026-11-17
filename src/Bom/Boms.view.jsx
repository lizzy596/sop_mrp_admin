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
  } = useTableData('boms', bomService.getAllBoms);

    const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  // Destructure setSelectedEditBom from your edit modal hook
const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();

    const getBomDetails = useCallback(async (id) => {
    try {
      const res = await bomService.getBomById(id);
      console.log('adsfjasdfopjdfsjasdfo[jfosdj', res)
      setSelectedItem(res.data)
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const editBomDetails = useCallback(async (id) => {
  try {
    const res = await bomService.getBomyId(id);
    setSelectedEditItem(res.data); 
    refetch();
  } catch {
    return;
  }
}, [refetch, setSelectedEditItem]);


  const deleteById = useCallback(async (id) => {
    try {
      await bomService.deleteBom(id);
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const updateBomById = useCallback(async (id, update) => {
    try {
      await bomService.updateBom(id, update);
      refetch();
    } catch {
      return;
    }
  }, [refetch]);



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
              title={'System Boms'}
              columns={bomColumns(
                getBomDetails,
                deleteById,
                updateBomById,
                editBomDetails, // Pass setSelectedEditBom here
                setIsEditOpen        // Pass toggle function to open modal on edit
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedItem(null); // Clear data so it's a fresh "Add"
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
          toggle={() => setIsOpen((isOpen) => !isOpen)}
          data={selectedItem}
          title={'Bom'}
        />
        <BomEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((isEditOpen) => !isEditOpen)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit Bom' : 'Add Bom'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Boms;