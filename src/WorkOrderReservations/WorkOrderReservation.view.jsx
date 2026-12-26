import React, { useCallback, useEffect, useState } from "react";
import useEditModal from "../shared/hooks/useEditModal";
import useCreateModal from "../shared/hooks/useCreateModal";
import { DataTableCard } from "../shared/components";
import WorkOrderReservationModal from "./WorkOrderReservationModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import workOrderReservationColumns from "./WorkOrderReservations.table";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import workOrderReservationService from "./workOrderReservation.service";
import workOrderService from "../WorkOrder/workOrder.service";
import itemService from "../Item/item.service";


const ALLOWED_ITEM_TYPES = new Set(["FINAL", "COMPONENT"]);

const WorkOrderReservations = () => {
  const role = authService.userValue?.role;

  const [workOrderFilter, setWorkOrderFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [reservedSum, setReservedSum] = useState(null);
  const [isSumLoading, setIsSumLoading] = useState(false);

  const fetchReservations = useCallback(
    (params) =>
      workOrderReservationService.getWorkOrderReservations({
        ...params,
        workOrderId: workOrderFilter || undefined,
        itemId: itemFilter || undefined,
        status: statusFilter || undefined,
      }),
    [workOrderFilter, itemFilter, statusFilter]
  );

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
  } = useTableData("workOrderReservations", fetchReservations);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();
  const { isCreateOpen, setIsCreateOpen } = useCreateModal();

  const [dropdownItems, setDropdownItems] = useState([]);
  const [dropdownWorkOrders, setDropdownWorkOrders] = useState([]);

  const refreshReservedSum = useCallback(async () => {
    if (!itemFilter) {
      setReservedSum(null);
      return;
    }

    setIsSumLoading(true);
    try {
      const res = await workOrderReservationService.getReservedQtySum({
        itemId: itemFilter,
        status: statusFilter || undefined,
      });
      setReservedSum(res?.data?.totalReservedQty ?? res?.data ?? 0);
    } catch (err) {
      console.error("Failed to load reserved quantity sum:", err);
      setReservedSum(null);
    } finally {
      setIsSumLoading(false);
    }
  }, [itemFilter, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    const loadDropdownOptions = async () => {
      try {
        const [itemsRes, workOrdersRes] = await Promise.all([
          itemService.getAllItems({ page: 1, limit: 1000 }),
          workOrderService.getAllWorkOrders({ page: 1, limit: 1000 }),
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

        const rawWorkOrders =
          workOrdersRes?.data?.results ?? workOrdersRes?.data ?? [];
        const mappedWorkOrders = Array.isArray(rawWorkOrders)
          ? rawWorkOrders
              .filter((wo) => wo?.id != null)
              .map((wo) => ({
                id: wo.id,
                workOrderNumber: wo.workOrderNumber ?? `WO-${wo.id}`,
              }))
          : [];

        setDropdownItems(filteredItems);
        setDropdownWorkOrders(mappedWorkOrders);
      } catch (err) {
        console.error(
          "Failed to load work order reservation dropdown options:",
          err
        );
      }
    };

    loadDropdownOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    refreshReservedSum();
  }, [refreshReservedSum]);

  const getReservationDetails = useCallback(
    async (id) => {
      try {
        const res = await workOrderReservationService.getReservationDetails(id);
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch {
        return;
      }
    },
    [setIsOpen, setSelectedItem]
  );





  const releaseById = useCallback(
    async (id) => {
      await workOrderReservationService.releaseReservation(id);
      await refetch();
      await refreshReservedSum();
    },
    [refetch, refreshReservedSum]
  );





  const canManage =
    role === "admin" || role === "systemAdmin" || role === "support";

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
        .reservations-scroll {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }
        .reservations-scroll .rdt_Table,
        .reservations-scroll .table {
          min-width: 1080px;
          width: max-content;
        }
      `}</style>

      <div className="container-fluid px-3 px-md-4 mt-5">
        <div className="row">
          <div className="col-12 col-xl-11">
            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-4">
                <label className="form-label">Work Order</label>
                <select
                  className="form-select"
                  value={workOrderFilter}
                  onChange={(e) => {
                    setWorkOrderFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Work Orders</option>
                  {dropdownWorkOrders.map((wo) => (
                    <option key={wo.id} value={wo.id}>
                      {wo.workOrderNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label">Item</label>
                <select
                  className="form-select"
                  value={itemFilter}
                  onChange={(e) => {
                    setItemFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Items</option>
                  {dropdownItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber} ({item.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-2">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="RELEASED">RELEASED</option>
                  <option value="CONSUMED">CONSUMED</option>
                </select>
              </div>

              <div className="col-12 col-md-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100"
                  onClick={() => {
                    setWorkOrderFilter("");
                    setItemFilter("");
                    setStatusFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            {itemFilter && (
              <div className="alert alert-info py-2 mb-3">
                Total reserved qty for selected item
                {statusFilter ? ` (${statusFilter})` : ""}:{" "}
                <strong>{isSumLoading ? "Loading..." : reservedSum}</strong>
              </div>
            )}

            <div className="reservations-scroll">
              <DataTableCard
                title={"Work Order Reservations"}
                columns={workOrderReservationColumns(
                  getReservationDetails,
                
                )}
              />
            </div>

            {canManage && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedItem(null);
                      setIsCreateOpen(true);
                    }}
                  >
                    Add Reservation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <WorkOrderReservationModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={"Work Order Reservation"}
        />

      </div>
    </SearchDataProvider>
  );
};

export default WorkOrderReservations;