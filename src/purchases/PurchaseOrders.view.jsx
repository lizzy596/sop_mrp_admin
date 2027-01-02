import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import itemService from "../Item/item.service";
import supplierService from "../suppliers/supplier.service";
import uomService from "../UOM/uom.service";
import userService from "../User/user.service";
import warehouseService from "../warehouse/warehouse.service";
import workOrderService from "../WorkOrder/workOrder.service";
import { PURCHASE_ORDER_STATUSES, formatLabel } from "./purchase.constants";
import purchaseService from "./purchase.service";
import purchaseOrderColumns from "./purchaseOrders.table";
import PurchaseOrderModal from "./PurchaseOrderModal";
import PurchaseOrderEditModal from "./PurchaseOrderEditModal";
import PurchaseOrderItemEditModal from "./PurchaseOrderItemEditModal";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.data?.error ||
  error?.message ||
  fallback;

const PurchaseOrders = () => {
  const navigate = useNavigate();
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [statusFilter, setStatusFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [buyerFilter, setBuyerFilter] = useState("");

  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [allPurchaseOrders, setAllPurchaseOrders] = useState([]);

  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [itemsRefreshVersion, setItemsRefreshVersion] = useState(0);

  const [itemModalState, setItemModalState] = useState({
    isOpen: false,
    data: null,
    purchaseOrder: null,
  });

  useEffect(() => {
    if (!actionNotice) return undefined;
    const timeoutId = setTimeout(() => {
      setActionNotice("");
    }, 2000);
    return () => clearTimeout(timeoutId);
  }, [actionNotice]);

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
    setFilter,
    refetch,
  } = useTableData("purchaseOrders", purchaseService.getAllPurchaseOrders);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();

  useEffect(() => {
    setFilter({
      status: statusFilter || undefined,
      supplierId: supplierFilter || undefined,
      buyerId: buyerFilter || undefined,
    });
  }, [statusFilter, supplierFilter, buyerFilter, setFilter]);

  const loadReferenceData = useCallback(async () => {
    try {
      const [
        suppliersRes,
        warehousesRes,
        usersRes,
        itemsRes,
        uomsRes,
        workOrdersRes,
        poListRes,
      ] = await Promise.all([
        supplierService.getAllSuppliers({ page: 1, limit: 100 }),
        warehouseService.getAllWarehouses({ page: 1, limit: 100 }),
        userService.getAllUsers({ page: 1, limit: 1000 }),
        itemService.getAllItems({ page: 1, limit: 1000 }),
        uomService.getAllUoms(),
        workOrderService.getAllWorkOrders({ page: 1, limit: 100 }),
        purchaseService.getAllPurchaseOrders({ page: 1, limit: 100 }),
      ]);

      if (suppliersRes && !suppliersRes.isError) {
        setSuppliers(extractList(suppliersRes));
      }
      if (warehousesRes && !warehousesRes.isError) {
        setWarehouses(extractList(warehousesRes));
      }
      if (usersRes && !usersRes.isError) {
        setUsers(extractList(usersRes).filter((u) => u?.id != null));
      }
      if (itemsRes && !itemsRes.isError) {
        setItems(extractList(itemsRes));
      }
      if (uomsRes && !uomsRes.isError) {
        setUoms(extractList(uomsRes));
      }
      if (workOrdersRes && !workOrdersRes.isError) {
        setWorkOrders(extractList(workOrdersRes));
      }
      if (poListRes && !poListRes.isError) {
        setAllPurchaseOrders(extractList(poListRes));
      }
    } catch (err) {
      console.error("Failed to load purchase order reference data:", err);
    }
  }, []);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  const refreshSelectedOrder = useCallback(
    async (poId) => {
      if (!poId) return;
      try {
        const res = await purchaseService.getPurchaseOrderById(poId);
        if (res && !res.isError && res.data) {
          setSelectedItem(res.data);
        }
      } catch (err) {
        console.error("Failed to refresh purchase order:", err);
      }
    },
    [setSelectedItem]
  );

  const handleView = useCallback(
    async (po) => {
      setActionError("");
      try {
        const res = await purchaseService.getPurchaseOrderById(po.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load purchase order details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load purchase order details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load purchase order details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleEdit = useCallback(
    async (po) => {
      setActionError("");
      try {
        const res = await purchaseService.getPurchaseOrderById(po.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load purchase order for editing."
          );
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load purchase order for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load purchase order for editing.")
        );
      }
    },
    [setIsEditOpen, setSelectedEditItem]
  );

  const handleCreate = useCallback(() => {
    setActionError("");
    setActionNotice("");
    setSelectedEditItem(null);
    setIsEditOpen(true);
  }, [setIsEditOpen, setSelectedEditItem]);

  const handleOrderSaved = useCallback(
    async (saved, isEditing) => {
      setActionError("");
      await Promise.all([refetch(), loadReferenceData()]);
      if (isEditing && selectedItem?.id === saved?.id) {
        setSelectedItem(saved);
      }
      setActionNotice(
        saved?.poNumber
          ? `Purchase order ${saved.poNumber} ${isEditing ? "updated" : "created"}.`
          : `Purchase order ${isEditing ? "updated" : "created"}.`
      );
    },
    [loadReferenceData, refetch, selectedItem, setSelectedItem]
  );

  const handleDeleteOrder = useCallback(
    async (po) => {
      const label = po?.poNumber || `#${po?.id}`;
      if (
        !window.confirm(
          `Delete purchase order ${label}? All associated line items will also be deleted.`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await purchaseService.deletePurchaseOrder(po.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete purchase order."
          );
        }
        if (selectedItem?.id === po.id) {
          setIsOpen(false);
        }
        await Promise.all([refetch(), loadReferenceData()]);
        setActionNotice(`Purchase order ${label} deleted.`);
      } catch (err) {
        console.error("Failed to delete purchase order:", err);
        setActionError(
          getErrorMessage(err, "Failed to delete purchase order.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [loadReferenceData, refetch, selectedItem, setIsOpen]
  );

  // Purchase item handlers
  const openAddItem = useCallback((po = null) => {
    setActionError("");
    setItemModalState({ isOpen: true, data: null, purchaseOrder: po });
  }, []);

  const openEditItem = useCallback((lineItem, po = null) => {
    setActionError("");
    setItemModalState({ isOpen: true, data: lineItem, purchaseOrder: po });
  }, []);

  const handleItemSaved = useCallback(
    async (savedItem, isEditing) => {
      setActionError("");
      setItemsRefreshVersion((v) => v + 1);
      await refetch();
      if (
        selectedItem?.id != null &&
        String(selectedItem.id) === String(savedItem?.purchaseOrderId)
      ) {
        await refreshSelectedOrder(selectedItem.id);
      }
      setActionNotice(
        isEditing ? "Purchase item updated." : "Purchase item added."
      );
    },
    [refetch, refreshSelectedOrder, selectedItem?.id]
  );

  const handleDeleteItem = useCallback(
    async (lineItem, onDone) => {
      if (!window.confirm(`Delete Line #${lineItem?.lineNumber}?`)) return;
      setActionError("");
      try {
        const res = await purchaseService.deletePurchaseOrderItem(lineItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete purchase item."
          );
        }
        setActionNotice("Purchase item deleted.");
        await refetch();
        if (selectedItem?.id != null) {
          await refreshSelectedOrder(selectedItem.id);
        }
        await onDone?.();
      } catch (err) {
        setActionError(
          getErrorMessage(err, "Failed to delete purchase item.")
        );
      }
    },
    [refetch, refreshSelectedOrder, selectedItem?.id]
  );

  const hasFilters = Boolean(statusFilter || supplierFilter || buyerFilter);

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

            <div className="d-flex justify-content-end mb-2">
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => navigate("/purchases/items")}
              >
                View Purchase Items
              </button>
            </div>

            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-3">
                <label htmlFor="poStatusFilter" className="form-label">
                  Status
                </label>
                <select
                  id="poStatusFilter"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  {PURCHASE_ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label htmlFor="poSupplierFilter" className="form-label">
                  Supplier
                </label>
                <select
                  id="poSupplierFilter"
                  className="form-select"
                  value={supplierFilter}
                  onChange={(e) => {
                    setSupplierFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Suppliers</option>
                  {suppliers.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.supplierCode
                        ? `${sup.supplierCode} — ${sup.name}`
                        : sup.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="poBuyerFilter" className="form-label">
                  Buyer
                </label>
                <select
                  id="poBuyerFilter"
                  className="form-select"
                  value={buyerFilter}
                  onChange={(e) => {
                    setBuyerFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Buyers</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.email || `User #${user.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100"
                  disabled={!hasFilters}
                  onClick={() => {
                    setStatusFilter("");
                    setSupplierFilter("");
                    setBuyerFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Purchase Orders"
              columns={purchaseOrderColumns({
                onView: handleView,
                onEdit: handleEdit,
                onAddItem: (row) => openAddItem(row),
                onDelete: handleDeleteOrder,
                isBusy,
              })}
            />

            {canManage && (
              <div className="d-flex flex-wrap gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCreate}
                >
                  Create Purchase Order
                </button>
                <button
                  type="button"
                  className="btn btn-outline-success"
                  onClick={() => openAddItem(null)}
                >
                  <i className="bi bi-plus-square me-1" />
                  Add Purchase Item
                </button>
              </div>
            )}
          </div>
        </div>

        <PurchaseOrderModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          canManage={canManage}
          refreshVersion={itemsRefreshVersion}
          onEditOrder={handleEdit}
          onAddItem={openAddItem}
          onEditItem={openEditItem}
          onDeleteItem={handleDeleteItem}
        />

        <PurchaseOrderEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          suppliers={suppliers}
          warehouses={warehouses}
          users={users}
          items={items}
          uoms={uoms}
          workOrders={workOrders}
          onSaved={handleOrderSaved}
        />

        <PurchaseOrderItemEditModal
          isOpen={itemModalState.isOpen}
          toggle={() =>
            setItemModalState({
              isOpen: false,
              data: null,
              purchaseOrder: null,
            })
          }
          data={itemModalState.data}
          defaultPurchaseOrder={itemModalState.purchaseOrder}
          purchaseOrders={allPurchaseOrders}
          items={items}
          uoms={uoms}
          workOrders={workOrders}
          onSaved={handleItemSaved}
        />
      </div>
    </SearchDataProvider>
  );
};

export default PurchaseOrders;
