import React, { useCallback } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import WorkOrderEditModal from './WorkOrderEditModal';
import WorkOrderModal from './WorkOrderModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import workOrderColumns from './workOrders.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import workOrderService from './workOrder.service';

const WorkOrders = () => {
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
  } = useTableData('workOrders', workOrderService.getAllWorkOrders);

    const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  // Destructure setSelectedEditWorkOrder from your edit modal hook
const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();

    const getWorkOrderDetails = useCallback(async (id) => {
    try {
      const res = await workOrderService.getWorkOrderById(id);
      console.log('adsfjasdfopjdfsjasdfo[jfosdj', res)
      setSelectedItem(res.data)
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const editWorkOrderDetails = useCallback(async (id) => {
  try {
    const res = await workOrderService.getWorkOrderyId(id);
    setSelectedEditItem(res.data); 
    refetch();
  } catch {
    return;
  }
}, [refetch, setSelectedEditItem]);


  const deleteById = useCallback(async (id) => {
    try {
      await workOrderService.deleteWorkOrder(id);
      refetch();
    } catch {
      return;
    }
  }, [refetch]);

  const updateWorkOrderById = useCallback(async (id, update) => {
    try {
      await workOrderService.updateWorkOrder(id, update);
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
              title={'System WorkOrders'}
              columns={workOrderColumns(
                getWorkOrderDetails,
                deleteById,
                updateWorkOrderById,
                editWorkOrderDetails, // Pass setSelectedEditWorkOrder here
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
                    Add WorkOrder
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <WorkOrderModal
          isOpen={isOpen}
          toggle={() => setIsOpen((isOpen) => !isOpen)}
          data={selectedItem}
          title={'WorkOrder'}
        />
        <WorkOrderEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((isEditOpen) => !isEditOpen)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? 'Edit WorkOrder' : 'Add WorkOrder'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default WorkOrders;