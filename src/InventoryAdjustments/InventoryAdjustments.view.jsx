import { useCallback, useEffect, useMemo, useState } from "react";
import { DataTableCard } from "../shared/components";
import useCreateModal from "../shared/hooks/useCreateModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import adjustmentCodeService from "../Labels/AdjustmentCodes/adjustmentCode.service";
import userService from "../User/user.service";
import AdjustmentDecisionModal from "./AdjustmentDecisionModal";
import InventoryAdjustmentCreateModal from "./InventoryAdjustmentCreateModal";
import InventoryAdjustmentModal from "./InventoryAdjustmentModal";
import inventoryAdjustmentService from "./inventoryAdjustment.service";
import inventoryAdjustmentColumns from "./inventoryAdjustments.table";

const ADJUSTMENT_STATUSES = [
  "PENDING_APPROVAL",
  "POSTED",
  "REJECTED",
  "CANCELLED",
];

const ADJUSTMENT_TXN_TYPES = [
  "ADJUSTMENT",
  "SCRAP",
  "TRANSFER_IN",
  "TRANSFER_OUT",
];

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

const InventoryAdjustments = () => {
  const currentUser = authService.userValue;
  const role = currentUser?.role;
  const canManage =
    role === "systemAdmin" || role === "admin" || role === "support";

  const [statusFilter, setStatusFilter] = useState("");
  const [txnTypeFilter, setTxnTypeFilter] = useState("");
  const [reasonFilter, setReasonFilter] = useState("");
  const [reasonCodes, setReasonCodes] = useState([]);
  const [users, setUsers] = useState([]);

  const [decisionState, setDecisionState] = useState({
    isOpen: false,
    adjustment: null,
    actionType: null,
  });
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
    "inventoryAdjustments",
    inventoryAdjustmentService.getAllInventoryAdjustments
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { isCreateOpen, setIsCreateOpen } = useCreateModal();

  useEffect(() => {
    setFilter({
      status: statusFilter || undefined,
      transactionTypeCode: txnTypeFilter || undefined,
      reasonCode: reasonFilter || undefined,
    });
  }, [statusFilter, txnTypeFilter, reasonFilter, setFilter]);

  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      try {
        const [reasonsRes, usersRes] = await Promise.all([
          adjustmentCodeService.getAllAdjustmentCodes(),
          userService.getAllUsers({ page: 1, limit: 1000 }),
        ]);
        if (!active) return;

        if (reasonsRes && !reasonsRes.isError) {
          setReasonCodes(extractList(reasonsRes));
        }
        if (usersRes && !usersRes.isError) {
          setUsers(extractList(usersRes));
        }
      } catch (err) {
        console.error(
          "Failed to load reference data for inventory adjustments:",
          err
        );
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  const userLookup = useMemo(
    () =>
      Object.fromEntries(
        users
          .filter((user) => user?.id != null)
          .map((user) => [user.id, user.email ?? `User #${user.id}`])
      ),
    [users]
  );

  const currentUserId = useMemo(() => {
    if (currentUser?.id != null) return currentUser.id;
    if (currentUser?.userId != null) return currentUser.userId;
    if (currentUser?.email) {
      const matched = users.find(
        (u) =>
          String(u?.email ?? "").toLowerCase() ===
          String(currentUser.email).toLowerCase()
      );
      if (matched?.id != null) return matched.id;
    }
    return null;
  }, [currentUser, users]);

  const handleView = useCallback(
    async (adjustment) => {
      setActionError("");
      try {
        const res = await inventoryAdjustmentService.getInventoryAdjustmentById(
          adjustment.id
        );
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to load adjustment details."
          );
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error("Failed to load inventory adjustment details:", err);
        setActionError(
          getErrorMessage(err, "Failed to load adjustment details.")
        );
      }
    },
    [setIsOpen, setSelectedItem]
  );

  const handleCreated = useCallback(
    async (created) => {
      setActionError("");
      await refetch();
      setActionNotice(
        created?.adjustmentNumber
          ? `Inventory adjustment ${created.adjustmentNumber} created (PENDING_APPROVAL).`
          : "Inventory adjustment created."
      );
    },
    [refetch]
  );

  const handleApprove = useCallback(
    async (adjustment) => {
      if (
        !window.confirm(
          `Approve and post inventory adjustment ${adjustment.adjustmentNumber}? This will update inventory and lock the adjustment.`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await inventoryAdjustmentService.approveInventoryAdjustment(
          adjustment.id
        );
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to approve inventory adjustment."
          );
        }
        await refetch();
        if (selectedItem?.id === adjustment.id) {
          setSelectedItem(res.data);
        }
        setActionNotice(
          `Inventory adjustment ${adjustment.adjustmentNumber} approved and posted.`
        );
      } catch (err) {
        console.error("Failed to approve inventory adjustment:", err);
        setActionError(
          getErrorMessage(err, "Failed to approve inventory adjustment.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [refetch, selectedItem, setSelectedItem]
  );

  const openDecisionModal = useCallback((adjustment, actionType) => {
    setActionError("");
    setActionNotice("");
    setDecisionState({ isOpen: true, adjustment, actionType });
  }, []);

  const closeDecisionModal = useCallback(() => {
    setDecisionState({ isOpen: false, adjustment: null, actionType: null });
  }, []);

  const handleDecisionConfirm = useCallback(
    async (adjustment, notes) => {
      const isReject = decisionState.actionType === "reject";
      setIsBusy(true);
      try {
        const res = isReject
          ? await inventoryAdjustmentService.rejectInventoryAdjustment(
              adjustment.id,
              notes
            )
          : await inventoryAdjustmentService.cancelInventoryAdjustment(
              adjustment.id,
              notes
            );
        if (res?.isError) {
          throw new Error(
            res?.data?.message ||
              `Failed to ${isReject ? "reject" : "cancel"} inventory adjustment.`
          );
        }
        await refetch();
        if (selectedItem?.id === adjustment.id) {
          setSelectedItem(res.data);
        }
        setActionNotice(
          `Inventory adjustment ${adjustment.adjustmentNumber} ${isReject ? "rejected" : "cancelled"}.`
        );
      } finally {
        setIsBusy(false);
      }
    },
    [decisionState.actionType, refetch, selectedItem, setSelectedItem]
  );

  const handleDelete = useCallback(
    async (adjustment) => {
      if (
        !window.confirm(
          `Delete inventory adjustment ${adjustment.adjustmentNumber}?`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsBusy(true);
      try {
        const res = await inventoryAdjustmentService.deleteInventoryAdjustment(
          adjustment.id
        );
        if (res?.isError) {
          throw new Error(
            res?.data?.message || "Failed to delete inventory adjustment."
          );
        }
        if (selectedItem?.id === adjustment.id) {
          setIsOpen(false);
        }
        await refetch();
        setActionNotice(
          `Inventory adjustment ${adjustment.adjustmentNumber} deleted.`
        );
      } catch (err) {
        console.error("Failed to delete inventory adjustment:", err);
        setActionError(
          getErrorMessage(err, "Failed to delete inventory adjustment.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [refetch, selectedItem, setIsOpen]
  );

  const hasFilters = Boolean(statusFilter || txnTypeFilter || reasonFilter);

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
                <label htmlFor="adjStatusFilter" className="form-label">
                  Status
                </label>
                <select
                  id="adjStatusFilter"
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  {ADJUSTMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="adjTypeFilter" className="form-label">
                  Transaction Type
                </label>
                <select
                  id="adjTypeFilter"
                  className="form-select"
                  value={txnTypeFilter}
                  onChange={(e) => {
                    setTxnTypeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Types</option>
                  {ADJUSTMENT_TXN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-4">
                <label htmlFor="adjReasonFilter" className="form-label">
                  Reason Code
                </label>
                <select
                  id="adjReasonFilter"
                  className="form-select"
                  value={reasonFilter}
                  onChange={(e) => {
                    setReasonFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Reason Codes</option>
                  {reasonCodes.map((reason) => (
                    <option key={reason.code} value={reason.code}>
                      {reason.name
                        ? `${reason.name} (${reason.code})`
                        : reason.code}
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
                    setTxnTypeFilter("");
                    setReasonFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Inventory Adjustments"
              columns={inventoryAdjustmentColumns({
                onView: handleView,
                onApprove: handleApprove,
                onReject: (row) => openDecisionModal(row, "reject"),
                onCancel: (row) => openDecisionModal(row, "cancel"),
                onDelete: handleDelete,
                userLookup,
                currentUserId,
                isBusy,
              })}
            />

            {canManage && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setActionError("");
                      setActionNotice("");
                      setIsCreateOpen(true);
                    }}
                  >
                    Create Adjustment
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <InventoryAdjustmentModal
          isOpen={isOpen}
          toggle={() => setIsOpen((previous) => !previous)}
          data={selectedItem}
          userLookup={userLookup}
          currentUserId={currentUserId}
          canManage={canManage}
          isBusy={isBusy}
          onApprove={handleApprove}
          onReject={(adj) => openDecisionModal(adj, "reject")}
          onCancel={(adj) => openDecisionModal(adj, "cancel")}
        />

        <InventoryAdjustmentCreateModal
          isOpen={isCreateOpen}
          toggle={() => setIsCreateOpen((previous) => !previous)}
          onCreated={handleCreated}
          title="Create Inventory Adjustment"
        />

        <AdjustmentDecisionModal
          isOpen={decisionState.isOpen}
          adjustment={decisionState.adjustment}
          actionType={decisionState.actionType}
          toggle={closeDecisionModal}
          onConfirm={handleDecisionConfirm}
        />
      </div>
    </SearchDataProvider>
  );
};

export default InventoryAdjustments;
