import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useEditModal from "../shared/hooks/useEditModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import itemService from "../Item/item.service";
import {
  SUPPLIER_APPROVAL_STATUSES,
  SUPPLIER_STATUSES,
  SUPPLIER_TYPES,
  formatLabel,
} from "./supplier.constants";
import supplierService from "./supplier.service";
import supplierColumns from "./suppliers.table";
import SupplierModal from "./SupplierModal";
import SupplierEditModal from "./SupplierEditModal";
import SupplierAddressModal from "./SupplierAddressModal";
import SupplierContactModal from "./SupplierContactModal";
import SupplierCertificationModal from "./SupplierCertificationModal";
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

const Suppliers = () => {
  const navigate = useNavigate();
  const role = authService.userValue?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [statusFilter, setStatusFilter] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [allSuppliers, setAllSuppliers] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [relatedRefreshVersion, setRelatedRefreshVersion] = useState(0);

  const [addressModalState, setAddressModalState] = useState({
    isOpen: false,
    data: null,
    supplier: null,
  });
  const [contactModalState, setContactModalState] = useState({
    isOpen: false,
    data: null,
    supplier: null,
  });
  const [certModalState, setCertModalState] = useState({
    isOpen: false,
    data: null,
    supplier: null,
  });
  const [supplierItemModalState, setSupplierItemModalState] = useState({
    isOpen: false,
    data: null,
    supplier: null,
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
  } = useTableData("suppliers", supplierService.getAllSuppliers);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } =
    useEditModal();

  useEffect(() => {
    setFilter({
      status: statusFilter || undefined,
      approvalStatus: approvalFilter || undefined,
      supplierType: typeFilter || undefined,
    });
  }, [statusFilter, approvalFilter, typeFilter, setFilter]);

  const loadReferenceData = useCallback(async () => {
    try {
      const [suppliersRes, itemsRes] = await Promise.all([
        supplierService.getAllSuppliers({ page: 1, limit: 100 }),
        itemService.getAllItems({ page: 1, limit: 1000 }),
      ]);
      if (suppliersRes && !suppliersRes.isError) {
        setAllSuppliers(extractList(suppliersRes));
      }
      if (itemsRes && !itemsRes.isError) {
        setAllItems(extractList(itemsRes));
      }
    } catch (err) {
      console.error("Failed to load supplier reference data:", err);
    }
  }, []);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  const handleView = useCallback(
    async (supplier) => {
      setActionError("");
      try {
        const res = await supplierService.getSupplierById(supplier.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load supplier details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load supplier details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load supplier details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleEdit = useCallback(
    async (supplier) => {
      setActionError("");
      try {
        const res = await supplierService.getSupplierById(supplier.id);
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load supplier for editing."
          );
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load supplier for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load supplier for editing.")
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

  const handleSupplierSaved = useCallback(
    async (saved, isEditing) => {
      setActionError("");
      await Promise.all([refetch(), loadReferenceData()]);
      if (isEditing && selectedItem?.id === saved?.id) {
        setSelectedItem(saved);
      }
      setActionNotice(
        saved?.name
          ? `Supplier "${saved.name}" ${isEditing ? "updated" : "created"}.`
          : `Supplier ${isEditing ? "updated" : "created"}.`
      );
    },
    [loadReferenceData, refetch, selectedItem, setSelectedItem]
  );

  const handleDeleteSupplier = useCallback(
    async (supplier) => {
      const label = supplier?.name || supplier?.supplierCode || `#${supplier?.id}`;
      if (
        !window.confirm(
          `Delete supplier "${label}"? Associated addresses, contacts, certifications, and supplier items will also be removed.`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await supplierService.deleteSupplier(supplier.id);
        if (res?.isError) {
          throw new Error(res?.data?.message || "Failed to delete supplier.");
        }
        if (selectedItem?.id === supplier.id) {
          setIsOpen(false);
        }
        await Promise.all([refetch(), loadReferenceData()]);
        setActionNotice(`Supplier "${label}" deleted.`);
      } catch (err) {
        console.error("Failed to delete supplier:", err);
        setActionError(getErrorMessage(err, "Failed to delete supplier."));
      } finally {
        setIsBusy(false);
      }
    },
    [loadReferenceData, refetch, selectedItem, setIsOpen]
  );

  // Address handlers
  const openAddAddress = useCallback((supplier = null) => {
    setActionError("");
    setAddressModalState({ isOpen: true, data: null, supplier });
  }, []);

  const openEditAddress = useCallback((address, supplier = null) => {
    setActionError("");
    setAddressModalState({ isOpen: true, data: address, supplier });
  }, []);

  const handleAddressSaved = useCallback((_saved, isEditing) => {
    setRelatedRefreshVersion((v) => v + 1);
    setActionNotice(
      isEditing ? "Supplier address updated." : "Supplier address added."
    );
  }, []);

  const handleDeleteAddress = useCallback(async (address, onDone) => {
    if (!window.confirm("Delete this supplier address?")) return;
    setActionError("");
    try {
      const res = await supplierService.deleteSupplierAddress(address.id);
      if (res?.isError) {
        throw new Error(
          res?.data?.message || "Failed to delete supplier address."
        );
      }
      setActionNotice("Supplier address deleted.");
      await onDone?.();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Failed to delete supplier address.")
      );
    }
  }, []);

  // Contact handlers
  const openAddContact = useCallback((supplier = null) => {
    setActionError("");
    setContactModalState({ isOpen: true, data: null, supplier });
  }, []);

  const openEditContact = useCallback((contact, supplier = null) => {
    setActionError("");
    setContactModalState({ isOpen: true, data: contact, supplier });
  }, []);

  const handleContactSaved = useCallback((_saved, isEditing) => {
    setRelatedRefreshVersion((v) => v + 1);
    setActionNotice(
      isEditing ? "Supplier contact updated." : "Supplier contact added."
    );
  }, []);

  const handleDeleteContact = useCallback(async (contact, onDone) => {
    if (!window.confirm(`Delete contact "${contact?.name || `#${contact?.id}`}"?`)) {
      return;
    }
    setActionError("");
    try {
      const res = await supplierService.deleteSupplierContact(contact.id);
      if (res?.isError) {
        throw new Error(
          res?.data?.message || "Failed to delete supplier contact."
        );
      }
      setActionNotice("Supplier contact deleted.");
      await onDone?.();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Failed to delete supplier contact.")
      );
    }
  }, []);

  // Certification handlers
  const openAddCertification = useCallback((supplier = null) => {
    setActionError("");
    setCertModalState({ isOpen: true, data: null, supplier });
  }, []);

  const openEditCertification = useCallback((cert, supplier = null) => {
    setActionError("");
    setCertModalState({ isOpen: true, data: cert, supplier });
  }, []);

  const handleCertificationSaved = useCallback((_saved, isEditing) => {
    setRelatedRefreshVersion((v) => v + 1);
    setActionNotice(
      isEditing
        ? "Supplier certification updated."
        : "Supplier certification added."
    );
  }, []);

  const handleDeleteCertification = useCallback(async (cert, onDone) => {
    if (
      !window.confirm(
        `Delete certification "${cert?.certificationType || `#${cert?.id}`}"?`
      )
    ) {
      return;
    }
    setActionError("");
    try {
      const res = await supplierService.deleteSupplierCertification(cert.id);
      if (res?.isError) {
        throw new Error(
          res?.data?.message || "Failed to delete supplier certification."
        );
      }
      setActionNotice("Supplier certification deleted.");
      await onDone?.();
    } catch (err) {
      setActionError(
        getErrorMessage(err, "Failed to delete supplier certification.")
      );
    }
  }, []);

  // Supplier Item handlers (from Supplier detail modal)
  const openAddSupplierItem = useCallback((supplier = null) => {
    setActionError("");
    setSupplierItemModalState({ isOpen: true, data: null, supplier });
  }, []);

  const openEditSupplierItem = useCallback((si, supplier = null) => {
    setActionError("");
    setSupplierItemModalState({ isOpen: true, data: si, supplier });
  }, []);

  const handleSupplierItemSaved = useCallback((_saved, isEditing) => {
    setRelatedRefreshVersion((v) => v + 1);
    setActionNotice(
      isEditing ? "Supplier item updated." : "Supplier item added."
    );
  }, []);

  const handleDeleteSupplierItem = useCallback(async (si, onDone) => {
    if (!window.confirm("Delete this supplier item link?")) return;
    setActionError("");
    try {
      const res = await supplierService.deleteSupplierItem(si.id);
      if (res?.isError) {
        throw new Error(
          res?.data?.message || "Failed to delete supplier item."
        );
      }
      setActionNotice("Supplier item deleted.");
      await onDone?.();
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to delete supplier item."));
    }
  }, []);

  const hasFilters = Boolean(statusFilter || approvalFilter || typeFilter);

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
                onClick={() => navigate("/suppliers/items")}
              >
                View Supplier Items
              </button>
            </div>

            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-3">
                <label htmlFor="supStatusFilter" className="form-label">
                  Status
                </label>
                <select
                  id="supStatusFilter"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  {SUPPLIER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="supApprovalFilter" className="form-label">
                  Approval Status
                </label>
                <select
                  id="supApprovalFilter"
                  className="form-select"
                  value={approvalFilter}
                  onChange={(e) => {
                    setApprovalFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Approval Statuses</option>
                  {SUPPLIER_APPROVAL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label htmlFor="supTypeFilter" className="form-label">
                  Supplier Type
                </label>
                <select
                  id="supTypeFilter"
                  className="form-select"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Types</option>
                  {SUPPLIER_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {formatLabel(type)}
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
                    setApprovalFilter("");
                    setTypeFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Suppliers"
              columns={supplierColumns({
                onView: handleView,
                onEdit: handleEdit,
                onAddAddress: (row) => openAddAddress(row),
                onAddContact: (row) => openAddContact(row),
                onDelete: handleDeleteSupplier,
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
                  Create Supplier
                </button>
                <button
                  type="button"
                  className="btn btn-outline-info"
                  onClick={() => openAddAddress(null)}
                >
                  <i className="bi bi-geo-alt-fill me-1" />
                  Add Supplier Address
                </button>
                <button
                  type="button"
                  className="btn btn-outline-success"
                  onClick={() => openAddContact(null)}
                >
                  <i className="bi bi-person-plus-fill me-1" />
                  Add Supplier Contact
                </button>
              </div>
            )}
          </div>
        </div>

        <SupplierModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          canManage={canManage}
          refreshVersion={relatedRefreshVersion}
          onEditSupplier={handleEdit}
          onAddAddress={openAddAddress}
          onEditAddress={openEditAddress}
          onDeleteAddress={handleDeleteAddress}
          onAddContact={openAddContact}
          onEditContact={openEditContact}
          onDeleteContact={handleDeleteContact}
          onAddCertification={openAddCertification}
          onEditCertification={openEditCertification}
          onDeleteCertification={handleDeleteCertification}
          onAddSupplierItem={openAddSupplierItem}
          onEditSupplierItem={openEditSupplierItem}
          onDeleteSupplierItem={handleDeleteSupplierItem}
        />

        <SupplierEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          onSaved={handleSupplierSaved}
        />

        <SupplierAddressModal
          isOpen={addressModalState.isOpen}
          toggle={() =>
            setAddressModalState({ isOpen: false, data: null, supplier: null })
          }
          data={addressModalState.data}
          defaultSupplier={addressModalState.supplier}
          suppliers={allSuppliers}
          onSaved={handleAddressSaved}
        />

        <SupplierContactModal
          isOpen={contactModalState.isOpen}
          toggle={() =>
            setContactModalState({ isOpen: false, data: null, supplier: null })
          }
          data={contactModalState.data}
          defaultSupplier={contactModalState.supplier}
          suppliers={allSuppliers}
          onSaved={handleContactSaved}
        />

        <SupplierCertificationModal
          isOpen={certModalState.isOpen}
          toggle={() =>
            setCertModalState({ isOpen: false, data: null, supplier: null })
          }
          data={certModalState.data}
          defaultSupplier={certModalState.supplier}
          suppliers={allSuppliers}
          onSaved={handleCertificationSaved}
        />

        <SupplierItemEditModal
          isOpen={supplierItemModalState.isOpen}
          toggle={() =>
            setSupplierItemModalState({
              isOpen: false,
              data: null,
              supplier: null,
            })
          }
          data={supplierItemModalState.data}
          defaultSupplier={supplierItemModalState.supplier}
          suppliers={allSuppliers}
          items={allItems}
          onSaved={handleSupplierItemSaved}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Suppliers;
