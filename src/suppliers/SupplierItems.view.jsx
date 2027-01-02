import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import itemService from "../Item/item.service";
import supplierService from "./supplier.service";
import supplierItemColumns from "./supplierItems.table";
import SupplierItemModal from "./SupplierItemModal";
import SupplierItemEditModal from "./SupplierItemEditModal";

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

const SupplierItems = () => {
  const navigate = useNavigate();
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [supplierFilter, setSupplierFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [preferredFilter, setPreferredFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const [suppliers, setSuppliers] = useState([]);
  const [items, setItems] = useState([]);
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
  } = useTableData("supplierItems", supplierService.getAllSupplierItems);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();

  useEffect(() => {
    setFilter({
      supplierId: supplierFilter || undefined,
      itemId: itemFilter || undefined,
      isPreferred: preferredFilter || undefined,
      isActive: activeFilter || undefined,
    });
  }, [supplierFilter, itemFilter, preferredFilter, activeFilter, setFilter]);

  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      try {
        const [suppliersRes, itemsRes] = await Promise.all([
          supplierService.getAllSuppliers({ page: 1, limit: 100 }),
          itemService.getAllItems({ page: 1, limit: 1000 }),
        ]);
        if (!active) return;
        if (suppliersRes && !suppliersRes.isError) {
          setSuppliers(extractList(suppliersRes));
        }
        if (itemsRes && !itemsRes.isError) {
          setItems(extractList(itemsRes));
        }
      } catch (err) {
        console.error("Failed to load supplier item reference data:", err);
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  const handleView = useCallback(
    async (supplierItem) => {
      setActionError("");
      try {
        const res = await supplierService.getSupplierItemById(supplierItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load supplier item details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load supplier item details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load supplier item details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleEdit = useCallback(
    async (supplierItem) => {
      setActionError("");
      try {
        const res = await supplierService.getSupplierItemById(supplierItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load supplier item for editing."
          );
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load supplier item for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load supplier item for editing.")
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
        `Supplier item ${isEditing ? "updated" : "created"}.`
      );
    },
    [refetch, selectedItem, setSelectedItem]
  );

  const handleDelete = useCallback(
    async (supplierItem) => {
      const label =
        supplierItem?.itemNumber ||
        supplierItem?.supplierItemNumber ||
        `#${supplierItem?.id}`;
      if (!window.confirm(`Delete supplier item "${label}"?`)) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await supplierService.deleteSupplierItem(supplierItem.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete supplier item."
          );
        }
        if (selectedItem?.id === supplierItem.id) {
          setIsOpen(false);
        }
        await refetch();
        setActionNotice(`Supplier item "${label}" deleted.`);
      } catch (err) {
        console.error("Failed to delete supplier item:", err);
        setActionError(
          getErrorMessage(err, "Failed to delete supplier item.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [refetch, selectedItem, setIsOpen]
  );

  const hasFilters = Boolean(
    supplierFilter || itemFilter || preferredFilter || activeFilter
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
                onClick={() => navigate("/suppliers")}
              >
                Back to Suppliers
              </button>
            </div>

            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-3">
                <label htmlFor="siSupplierFilter" className="form-label">
                  Supplier
                </label>
                <select
                  id="siSupplierFilter"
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
                <label htmlFor="siItemFilter" className="form-label">
                  Item
                </label>
                <select
                  id="siItemFilter"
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

              <div className="col-12 col-md-2">
                <label htmlFor="siPreferredFilter" className="form-label">
                  Preferred
                </label>
                <select
                  id="siPreferredFilter"
                  className="form-select"
                  value={preferredFilter}
                  onChange={(e) => {
                    setPreferredFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="true">Preferred Only</option>
                  <option value="false">Non-Preferred</option>
                </select>
              </div>

              <div className="col-12 col-md-2">
                <label htmlFor="siActiveFilter" className="form-label">
                  Active
                </label>
                <select
                  id="siActiveFilter"
                  className="form-select"
                  value={activeFilter}
                  onChange={(e) => {
                    setActiveFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="true">Active Only</option>
                  <option value="false">Inactive Only</option>
                </select>
              </div>

              <div className="col-12 col-md-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100"
                  disabled={!hasFilters}
                  onClick={() => {
                    setSupplierFilter("");
                    setItemFilter("");
                    setPreferredFilter("");
                    setActiveFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Supplier Items"
              columns={supplierItemColumns({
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
                    Create Supplier Item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <SupplierItemModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          canManage={canManage}
          onEdit={handleEdit}
        />

        <SupplierItemEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          suppliers={suppliers}
          items={items}
          onSaved={handleSaved}
        />
      </div>
    </SearchDataProvider>
  );
};

export default SupplierItems;
