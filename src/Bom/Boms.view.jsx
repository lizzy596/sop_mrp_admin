import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import useEditModal from "../shared/hooks/useEditModal";
import { DataTableCard } from "../shared/components";
import BomEditModal from "./BomEditModal";
import BomModal from "./BomModal";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import bomColumns from "./boms.table";
import { SearchDataProvider } from "../shared/context/search-context";
import authService from "../Auth/auth.service";
import bomService from "./bom.service";

const extractRows = (tableData) => {
  if (Array.isArray(tableData)) return tableData;
  if (Array.isArray(tableData?.results)) return tableData.results;
  if (Array.isArray(tableData?.data?.results)) return tableData.data.results;
  if (Array.isArray(tableData?.data)) return tableData.data;
  return [];
};

const resolveDisplayRevision = (revisions) => {
  if (!Array.isArray(revisions) || revisions.length === 0) {
    return null;
  }
  const activeRev = revisions.find(
    (rev) => String(rev?.status ?? "").toUpperCase() === "ACTIVE"
  );
  if (activeRev) {
    return activeRev;
  }
  const sorted = [...revisions].sort(
    (a, b) => Number(b?.revisionNumber ?? 0) - Number(a?.revisionNumber ?? 0)
  );
  return sorted[0] ?? null;
};

const Boms = () => {
  const navigate = useNavigate();
  const role = authService.userValue?.role;
  const [actionError, setActionError] = useState("");
  const [revisionByBomId, setRevisionByBomId] = useState({});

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
    refetch,
  } = useTableData("boms", bomService.getAllBoms);

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const {
    selectedEditItem,
    setSelectedEditItem,
    isEditOpen,
    setIsEditOpen,
  } = useEditModal();

  const loadBomRevisionsSummary = useCallback(async (rows) => {
    const ids = [
      ...new Set(rows.map((row) => row?.id).filter((id) => id != null)),
    ];
    if (ids.length === 0) {
      setRevisionByBomId({});
      return;
    }

    try {
      const entries = await Promise.all(
        ids.map(async (bomId) => {
          try {
            const res = await bomService.getBomRevisions(bomId);
            if (res?.isError) return [bomId, null];
            const revisions = Array.isArray(res?.data) ? res.data : [];
            return [bomId, resolveDisplayRevision(revisions)];
          } catch {
            return [bomId, null];
          }
        })
      );
      setRevisionByBomId(Object.fromEntries(entries));
    } catch (error) {
      console.error("Failed to load BOM revision summaries:", error);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const rows = extractRows(data);

    const fetchSummaries = async () => {
      const ids = [
        ...new Set(rows.map((row) => row?.id).filter((id) => id != null)),
      ];
      if (ids.length === 0) {
        if (active) setRevisionByBomId({});
        return;
      }

      const entries = await Promise.all(
        ids.map(async (bomId) => {
          try {
            const res = await bomService.getBomRevisions(bomId);
            if (res?.isError) return [bomId, null];
            const revisions = Array.isArray(res?.data) ? res.data : [];
            return [bomId, resolveDisplayRevision(revisions)];
          } catch {
            return [bomId, null];
          }
        })
      );
      if (active) {
        setRevisionByBomId(Object.fromEntries(entries));
      }
    };

    fetchSummaries();
    return () => {
      active = false;
    };
  }, [data]);

  const enrichedData = useMemo(() => {
    const attachRevision = (rows) =>
      rows.map((row) => {
        const displayRev = revisionByBomId[row?.id] ?? null;
        return {
          ...row,
          revisionNumber:
            row?.revisionNumber ?? displayRev?.revisionNumber ?? null,
          revisionCode: row?.revisionCode ?? displayRev?.revisionCode ?? null,
          revisionStatus:
            row?.status ?? row?.revisionStatus ?? displayRev?.status ?? null,
        };
      });

    if (Array.isArray(data)) {
      return attachRevision(data);
    }
    if (Array.isArray(data?.results)) {
      return { ...data, results: attachRevision(data.results) };
    }
    if (Array.isArray(data?.data?.results)) {
      return {
        ...data,
        data: { ...data.data, results: attachRevision(data.data.results) },
      };
    }
    if (Array.isArray(data?.data)) {
      return { ...data, data: attachRevision(data.data) };
    }
    return data;
  }, [data, revisionByBomId]);

  const refreshAll = useCallback(async () => {
    const refreshed = await refetch();
    await loadBomRevisionsSummary(extractRows(refreshed?.data ?? data));
  }, [refetch, loadBomRevisionsSummary, data]);

  const getBomDetails = useCallback(
    async (id) => {
      setActionError("");
      try {
        const res = await bomService.getBomById(id);
        if (res?.isError) {
          setActionError(res?.data?.message || "Failed to load BOM details.");
          return;
        }
        setSelectedItem(res.data);
        setIsOpen(true);
      } catch (error) {
        console.error("Failed to load BOM details:", error);
        setActionError(error?.message || "Failed to load BOM details.");
      }
    },
    [setSelectedItem, setIsOpen]
  );

  const editBomDetails = useCallback(
    async (id) => {
      setActionError("");
      try {
        const res = await bomService.getBomById(id);
        if (res?.isError) {
          setActionError(
            res?.data?.message || "Failed to load BOM for editing."
          );
          return;
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (error) {
        console.error("Failed to load BOM for editing:", error);
        setActionError(error?.message || "Failed to load BOM for editing.");
      }
    },
    [setSelectedEditItem, setIsEditOpen]
  );

  const viewBomRevisions = useCallback(
    (row) => {
      navigate(`/production/boms/${row.id}/revisions`, {
        state: {
          itemNumber: row?.itemNumber || row?.productNumber || "",
          assemblyNotes: row?.assemblyNotes || "",
        },
      });
    },
    [navigate]
  );

  const deleteById = useCallback(
    async (id) => {
      setActionError("");
      try {
        const res = await bomService.deleteBom(id);
        if (res?.isError) {
          setActionError(res?.data?.message || "Failed to delete BOM.");
          return;
        }
        await refreshAll();
      } catch (error) {
        console.error("Failed to delete BOM:", error);
        setActionError(error?.message || "Failed to delete BOM.");
      }
    },
    [refreshAll]
  );

  const updateBomById = useCallback(
    async (id, update) => {
      setActionError("");
      try {
        const res = await bomService.updateBom(id, update);
        if (res?.isError) {
          setActionError(res?.data?.message || "Failed to update BOM.");
          return;
        }
        await refreshAll();
      } catch (error) {
        console.error("Failed to update BOM:", error);
        setActionError(error?.message || "Failed to update BOM.");
      }
    },
    [refreshAll]
  );

  const handleRefreshQuery = useCallback(() => {
    setActionError("");
    refreshAll();
  }, [refreshAll]);

  return (
    <SearchDataProvider
      value={{
        data: enrichedData,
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
      <div className="container-fluid px-1 px-sm-2 mt-2 mt-md-3 min-w-0">
        <div className="row g-0">
          <div className="col-12 min-w-0">
            {actionError && (
              <div
                className="alert alert-danger alert-dismissible fade show mb-3"
                role="alert"
              >
                {actionError}
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setActionError("")}
                ></button>
              </div>
            )}
            <DataTableCard
              title={"Boms"}
              columns={bomColumns(
                getBomDetails,
                deleteById,
                updateBomById,
                editBomDetails,
                viewBomRevisions
              )}
            />
            {(role === "admin" ||
              role === "systemAdmin" ||
              role === "support") && (
              <div className="row mt-3">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedEditItem(null);
                      setIsEditOpen(true);
                    }}
                  >
                    Add Bom
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <BomModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={"Bom"}
        />

        <BomEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshQuery}
          title={selectedEditItem ? "Edit Bom" : "Add Bom"}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Boms;
