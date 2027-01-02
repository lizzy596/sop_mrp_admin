import { useCallback, useEffect, useState } from "react";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import userService from "../User/user.service";
import { WAREHOUSE_STATUSES, WAREHOUSE_TYPES } from "./warehouse.constants";
import warehouseService from "./warehouse.service";
import warehouseColumns from "./warehouses.table";
import WarehouseModal from "./WarehouseModal";
import WarehouseEditModal from "./WarehouseEditModal";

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

const Warehouses = () => {
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [defaultFilter, setDefaultFilter] = useState("");
  const [users, setUsers] = useState([]);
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
  } = useTableData("warehouses", warehouseService.getAllWarehouses);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();

  useEffect(() => {
    setFilter({
      status: statusFilter || undefined,
      warehouseType: typeFilter || undefined,
      isDefault: defaultFilter || undefined,
    });
  }, [statusFilter, typeFilter, defaultFilter, setFilter]);

  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      try {
        const res = await userService.getAllUsers({ page: 1, limit: 1000 });
        if (!active) return;
        if (res && !res.isError) {
          setUsers(extractList(res).filter((u) => u?.id != null));
        }
      } catch (err) {
        console.error("Failed to load users for warehouses:", err);
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, []);

  const handleView = useCallback(
    async (warehouse) => {
      setActionError("");
      try {
        const res = await warehouseService.getWarehouseById(warehouse.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load warehouse details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load warehouse details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load warehouse details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleEdit = useCallback(
    async (warehouse) => {
      setActionError("");
      try {
        const res = await warehouseService.getWarehouseById(warehouse.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load warehouse for editing."
          );
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load warehouse for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load warehouse for editing.")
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
        saved?.name
          ? `Warehouse "${saved.name}" ${isEditing ? "updated" : "created"}.`
          : `Warehouse ${isEditing ? "updated" : "created"}.`
      );
    },
    [refetch, selectedItem, setSelectedItem]
  );

  const handleDelete = useCallback(
    async (warehouse) => {
      const label = warehouse?.name || `#${warehouse?.id}`;
      if (!window.confirm(`Delete warehouse "${label}"?`)) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await warehouseService.deleteWarehouse(warehouse.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete warehouse."
          );
        }
        if (selectedItem?.id === warehouse.id) {
          setIsOpen(false);
        }
        await refetch();
        setActionNotice(`Warehouse "${label}" deleted.`);
      } catch (err) {
        console.error("Failed to delete warehouse:", err);
        setActionError(getErrorMessage(err, "Failed to delete warehouse."));
      } finally {
        setIsBusy(false);
      }
    },
    [refetch, selectedItem, setIsOpen]
  );

  const hasFilters = Boolean(statusFilter || typeFilter || defaultFilter);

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

            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-3">
                <label htmlFor="whStatusFilter" className="form-label">
                  Status
                </label>
                <select
                  id="whStatusFilter"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  {WAREHOUSE_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label htmlFor="whTypeFilter" className="form-label">
                  Warehouse Type
                </label>
                <select
                  id="whTypeFilter"
                  className="form-select"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Types</option>
                  {WAREHOUSE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="whDefaultFilter" className="form-label">
                  Default
                </label>
                <select
                  id="whDefaultFilter"
                  className="form-select"
                  value={defaultFilter}
                  onChange={(e) => {
                    setDefaultFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All</option>
                  <option value="true">Default Only</option>
                  <option value="false">Non-Default Only</option>
                </select>
              </div>

              <div className="col-12 col-md-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100"
                  disabled={!hasFilters}
                  onClick={() => {
                    setStatusFilter("");
                    setTypeFilter("");
                    setDefaultFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Warehouses"
              columns={warehouseColumns({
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
                    Create Warehouse
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <WarehouseModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          canManage={canManage}
          onEdit={handleEdit}
        />

        <WarehouseEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          users={users}
          onSaved={handleSaved}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Warehouses;
