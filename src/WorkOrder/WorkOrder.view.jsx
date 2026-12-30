import React, { useCallback, useEffect, useState } from "react";
import useEditModal from "../shared/hooks/useEditModal";
import useCreateModal from "../shared/hooks/useCreateModal";
import { DataTableCard } from "../shared/components";
import WorkOrderModal from "./WorkOrderModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import workOrderColumns from "./WorkOrders.table";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import workOrderService from "./workOrder.service";
import userService from "../User/user.service";
import itemService from "../Item/item.service";
import CreateWorkOrderModal from "./CreateWorkOrderModal";
import EditWorkOrderModal from "./EditWorkOrderModal";

const ALLOWED_ITEM_TYPES = new Set(["FINAL", "COMPONENT"]);

const WorkOrders = () => {
  const role = authService.userValue?.role;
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
  } = useTableData("workOrders", workOrderService.getAllWorkOrders);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();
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
                  String(item?.type ?? item?.itemType ?? "").toUpperCase()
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
        console.error("Failed to load work order dropdown options:", err);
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
        setIsOpen(true);
      } catch {
        return;
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const editWorkOrderDetails = useCallback(
    async (id) => {
      try {
        const res = await workOrderService.getWorkOrderDetails(id);
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch {
        return;
      }
    },
    [setIsEditOpen, setSelectedEditItem]
  );

  const deleteById = useCallback(
    async (id) => {
      await workOrderService.deleteWorkOrder(id);
      await refetch();
    },
    [refetch]
  );

  const updateWorkOrderById = useCallback(
    async (id, update) => {
      if (!update) return null;
      const res = await workOrderService.updateWorkOrder(id, update);
      if (res?.isError) {
        throw new Error(
          res?.data?.message ||
            res?.data?.error ||
            "Failed to update work order."
        );
      }
      await refetch();
      return res?.data;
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
        sortBy,
        search,
        setSearch,
        isSearch: true,
      }}
    >
      <style>{`
        .work-orders-scroll {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }
        .work-orders-scroll .rdt_Table,
        .work-orders-scroll .table {
          min-width: 1185px;
          width: max-content;
        }
      `}</style>

      <div className="container-fluid px-3 px-md-4 mt-5">
        <div className="row">
          <div className="col-12 col-xl-11">
            <div className="work-orders-scroll">
              <DataTableCard
                title={"Work Orders"}
                columns={workOrderColumns(
                  getWorkOrderDetails,
                  deleteById,
                  updateWorkOrderById,
                  editWorkOrderDetails,
                  setIsEditOpen
                )}
              />
            </div>

            {(role === "admin" ||
              role === "systemAdmin" ||
              role === "support") && (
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
          title={"WorkOrder"}
        />

        <EditWorkOrderModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          users={dropdownUsers}
          handleSubmit={refetch}
          onSubmit={updateWorkOrderById}
          title="Edit WorkOrder"
        />

        <CreateWorkOrderModal
          isOpen={isCreateOpen}
          toggle={() => setIsCreateOpen((prev) => !prev)}
          items={dropdownItems}
          users={dropdownUsers}
          onSubmit={handleCreateWorkOrder}
          title={"Add WorkOrder"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default WorkOrders;