import React, { useCallback, useEffect, useState } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import useCreateModal from '../shared/hooks/useCreateModal';
import { DataTableCard } from '../shared/components';
import WorkOrderEditModal from './WorkOrderEditModal';
import WorkOrderModal from './WorkOrderModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import workOrderColumns from './WorkOrders.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import workOrderService from './workOrder.service';
import userService from '../User/user.service';
import itemService from '../Item/item.service';
import CreateWorkOrderModal from './CreateWorkOrderModal';
import EditWorkOrderModal from './EditWorkOrderModal';

const ALLOWED_ITEM_TYPES = new Set(['FINAL', 'COMPONENT']);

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
    refetch,
  } = useTableData('workOrders', workOrderService.getAllWorkOrders);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();
  const { isCreateOpen, setIsCreateOpen } = useCreateModal();

  const [dropdownItems, setDropdownItems] = useState([]);
  const [dropdownUsers, setDropdownUsers] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadDropdownOptions = async () => {
      try {
        const [itemsRes, usersRes] = await Promise.all([
          itemService.getAllItems({ page: 1, limit: 1000 }),
          userService.getAllUsers({ page: 1, limit: 1000 }),
        ]);

        if (!isMounted) return;

        const rawItems = itemsRes?.data?.results ?? itemsRes?.data ?? [];
        const filteredItems = Array.isArray(rawItems)
          ? rawItems
              .filter((item) =>
                ALLOWED_ITEM_TYPES.has(
                  String(item?.type ?? item?.itemType ?? '').toUpperCase()
                )
              )
              .map((item) => ({
                id: item.id,
                itemNumber: item.itemNumber,
                type: item.type ?? item.itemType,
              }))
          : [];

        const rawUsers = usersRes?.data?.results ?? usersRes?.data ?? [];
        const mappedUsers = Array.isArray(rawUsers)
          ? rawUsers
              .filter((user) => user?.id != null && user?.email)
              .map((user) => ({
                id: user.id,
                email: user.email,
              }))
          : [];

        setDropdownItems(filteredItems);
        setDropdownUsers(mappedUsers);
      } catch (err) {
        console.error('Failed to load work order dropdown options:', err);
      }
    };

    loadDropdownOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  const getWorkOrderDetails = useCallback(
    async (id) => {
      try {
        const res = await workOrderService.getWorkOrderDetails(id);
        setSelectedItem(res.data);
        refetch();
      } catch {
        return;
      }
    },
    [refetch, setSelectedItem]
  );

 

  const editWorkOrderDetails = useCallback(
    async (id) => {
      try {
        const res = await workOrderService.getWorkOrderDetails(id);
        setSelectedEditItem(res.data);
        refetch();
      } catch {
        return;
      }
    },
    [refetch, setSelectedEditItem]
  );

  const deleteById = useCallback(
    async (id) => {
      try {
        await workOrderService.deleteWorkOrder(id);
        refetch();
      } catch {
        return;
      }
    },
    [refetch]
  );

  const updateWorkOrderById = useCallback(
    async (id, update) => {
      try {
        await workOrderService.updateWorkOrder(id, update);
        console.log('updating work order', update)
        refetch();
      } catch {
        return;
      }
    },
    [refetch]
  );

  const handleCreateWorkOrder = useCallback(
    async (payload) => {
      const res = await workOrderService.createWorkOrder(payload);
      await refetch();
      return res?.data;
    },
    [refetch]
  );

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
              title={'Work Orders'}
              columns={workOrderColumns(
                getWorkOrderDetails,
                deleteById,
                updateWorkOrderById,
                editWorkOrderDetails,
                setIsEditOpen,
                setIsCreateOpen
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedItem(null);
                      setIsCreateOpen(true);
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
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={'WorkOrder'}
        />

        <EditWorkOrderModal
         isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          users={dropdownUsers}
          onSubmit={updateWorkOrderById}
          title="Edit WorkOrder"
        />

        <CreateWorkOrderModal
          isOpen={isCreateOpen}
          toggle={() => setIsCreateOpen((prev) => !prev)}
          items={dropdownItems}
          users={dropdownUsers}
          onSubmit={handleCreateWorkOrder}
          title={'Add WorkOrder'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default WorkOrders;