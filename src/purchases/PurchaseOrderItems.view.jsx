import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import itemService from "../Item/item.service";
import uomService from "../UOM/uom.service";
import workOrderService from "../WorkOrder/workOrder.service";
import purchaseService from "./purchase.service";
import purchaseOrderItemColumns from "./purchaseOrderItems.table";
import PurchaseOrderItemModal from "./PurchaseOrderItemModal";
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

const PurchaseOrderItems = () => {
  const navigate = useNavigate();
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [poFilter, setPoFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [workOrderFilter, setWorkOrderFilter] = useState("");

  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);

  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");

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
  } = useTableData(
    "purchaseOrderItems",
    purchaseService.getAllPurchaseOrderItems
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();

  useEffect(() => {
    setFilter({
      purchaseOrderId: poFilter || undefined,
      itemId: itemFilter || undefined,
      workOrderId: workOrderFilter || undefined,
    });
  }, [poFilter, itemFilter, workOrderFilter, setFilter]);

  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      try {
        const [poRes, itemsRes, uomsRes, woRes] = await Promise.all([
          purchaseService.getAllPurchaseOrders({ page: 1, limit: 100 }),
          itemService.getAllItems({ page: 1, limit: 1000 }),
          uomService.getAllUoms(),
          workOrderService.getAllWorkOrders({ page: 1, limit: 100 }),
        ]);
        if (!active) return;
        if (poRes && !poRes.isError) setPurchaseOrders(extractList(poRes));
        if (itemsRes && !itemsRes.isError) setItems(extractList(itemsRes));
        if (uomsRes && !uomsRes.isError) setUoms(extractList(uomsRes));
        if (woRes && !woRes.isError) setWorkOrders(extractList(woRes));
      } catch (err) {
        console.error("Failed to load purchase item reference data:", err);
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  const handleView = useCallback(
    async (lineItem) => {
      setActionError("");
      try {
        const res = await purchaseService.getPurchaseOrderItemById(lineItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load purchase item details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load purchase item details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load purchase item details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleEdit = useCallback(
    async (lineItem) => {
      setActionError("");
      try {
        const res = await purchaseService.getPurchaseOrderItemById(lineItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load purchase item for editing."
          );
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load purchase item for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load purchase item for editing.")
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

  const handleSaved = useCallback(
    async (saved, isEditing) => {
      setActionError("");
      await refetch();
      if (isEditing && selectedItem?.id === saved?.id) {
        setSelectedItem(saved);
      }
      setActionNotice(
        `Purchase item ${isEditing ? "updated" : "added"}.`
      );
    },
    [refetch, selectedItem, setSelectedItem]
  );

  const handleDelete = useCallback(
    async (lineItem) => {
      const label = `${lineItem?.poNumber || `PO #${lineItem?.purchaseOrderId}`} Line #${lineItem?.lineNumber}`;
      if (!window.confirm(`Delete purchase item ${label}?`)) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await purchaseService.deletePurchaseOrderItem(lineItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete purchase item."
          );
        }
        if (selectedItem?.id === lineItem.id) {
          setIsOpen(false);
        }
        await refetch();
        setActionNotice(`Purchase item ${label} deleted.`);
      } catch (err) {
        console.error("Failed to delete purchase item:", err);
        setActionError(
          getErrorMessage(err, "Failed to delete purchase item.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [refetch, selectedItem, setIsOpen]
  );

  const hasFilters = Boolean(poFilter || itemFilter || workOrderFilter);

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
                onClick={() => navigate("/purchases/orders")}
              >
                Back to Purchase Orders
              </button>
            </div>

            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="poiOrderFilter" className="form-label">
                  Purchase Order
                </label>
                <select
                  id="poiOrderFilter"
                  className="form-select"
                  value={poFilter}
                  onChange={(e) => {
                    setPoFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Purchase Orders</option>
                  {purchaseOrders.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.poNumber}
                      {po.supplierName ? ` — ${po.supplierName}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="poiItemFilter" className="form-label">
                  Item
                </label>
                <select
                  id="poiItemFilter"
                  className="form-select"
                  value={itemFilter}
                  onChange={(e) => {
                    setItemFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Items</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.itemNumber}
                      {item.name ? ` — ${item.name}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="poiWoFilter" className="form-label">
                  Work Order
                </label>
                <select
                  id="poiWoFilter"
                  className="form-select"
                  value={workOrderFilter}
                  onChange={(e) => {
                    setWorkOrderFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Work Orders</option>
                  {workOrders.map((wo) => (
                    <option key={wo.id} value={wo.id}>
                      {wo.workOrderNumber || `WO #${wo.id}`}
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
                    setPoFilter("");
                    setItemFilter("");
                    setWorkOrderFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Purchase Order Items"
              columns={purchaseOrderItemColumns({
                onView: handleView,
                onEdit: handleEdit,
                onDelete: handleDelete,
                isBusy,
              })}
            />

            {canManage && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleCreate}
                  >
                    Add Purchase Item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <PurchaseOrderItemModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          canManage={canManage}
          onEdit={handleEdit}
        />

        <PurchaseOrderItemEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          purchaseOrders={purchaseOrders}
          items={items}
          uoms={uoms}
          workOrders={workOrders}
          onSaved={handleSaved}
        />
      </div>
    </SearchDataProvider>
  );
};

export default PurchaseOrderItems;
