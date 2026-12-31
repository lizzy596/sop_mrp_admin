import { useCallback, useMemo, useState } from "react";
import { useQuery } from "react-query";
import { Link, useLocation, useParams } from "react-router";
import { DataTableCard } from "../shared/components";
import { SearchDataProvider } from "../shared/context/search-context";
import useEditModal from "../shared/hooks/useEditModal";
import BomEditModal from "./BomEditModal";
import BomRevisionModal from "./BomRevisionModal";
import bomService from "./bom.service";
import bomRevisionColumns from "./bomRevisions.table";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const BomRevisions = () => {
  const { bomId } = useParams();
  const location = useLocation();
  const routeState = location.state || {};

  const [search, setSearchState] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("revisionNumber:desc");
  const [actionError, setActionError] = useState("");

  const [selectedRevision, setSelectedRevision] = useState(null);
  const [revisionItems, setRevisionItems] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [modalError, setModalError] = useState("");

  const {
    selectedEditItem,
    setSelectedEditItem,
    isEditOpen,
    setIsEditOpen,
  } = useEditModal();

  const {
    data: revisionsData,
    isLoading,
    error: loadError,
    refetch,
  } = useQuery(
    ["bomRevisions", bomId],
    async () => {
      const [revRes, bomRes] = await Promise.all([
        bomService.getBomRevisions(bomId),
        bomService.getBomById(bomId).catch(() => null),
      ]);

      if (revRes?.isError) {
        throw new Error(
          revRes?.data?.message || "Failed to load BOM revisions."
        );
      }

      const revisions = Array.isArray(revRes?.data) ? revRes.data : [];
      const bomPayload = bomRes && !bomRes.isError ? bomRes.data : null;
      const itemNumber =
        bomPayload?.bom?.itemNumber ||
        bomPayload?.itemNumber ||
        routeState.itemNumber ||
        "";
      const assemblyNotes =
        bomPayload?.bom?.assemblyNotes || routeState.assemblyNotes || "";

      return { revisions, itemNumber, assemblyNotes };
    },
    {
      enabled: Boolean(bomId),
      keepPreviousData: true,
    }
  );

  const rawRevisions = useMemo(
    () => revisionsData?.revisions ?? [],
    [revisionsData]
  );
  const itemNumber = revisionsData?.itemNumber || routeState.itemNumber || "";
  const assemblyNotes =
    revisionsData?.assemblyNotes || routeState.assemblyNotes || "";

  const setSearch = useCallback((value) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = rawRevisions.filter((rev) => {
      if (!query) return true;
      const haystacks = [
        rev?.revisionNumber,
        rev?.revisionCode,
        rev?.status,
        rev?.changeSummary,
        rev?.createdByEmail,
        rev?.activatedByEmail,
      ];
      return haystacks.some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(query)
      );
    });

    if (!sortBy) return filtered;

    const [field, direction = "desc"] = String(sortBy).split(":");
    const dirMultiplier = direction.toLowerCase() === "desc" ? -1 : 1;

    return [...filtered].sort((a, b) => {
      const aVal = a?.[field] ?? "";
      const bVal = b?.[field] ?? "";
      return (
        String(aVal).localeCompare(String(bVal), undefined, {
          numeric: true,
        }) * dirMultiplier
      );
    });
  }, [rawRevisions, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / limit));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredAndSorted.slice(start, start + limit);
  }, [filteredAndSorted, currentPage, limit]);

  const viewRevisionDetails = useCallback(async (revision) => {
    setSelectedRevision(revision);
    setRevisionItems([]);
    setModalError("");
    setIsModalOpen(true);
    setIsLoadingItems(true);

    try {
      const res = await bomService.getBomRevisionWithItems(revision.id);
      if (res?.isError) {
        setModalError(res?.data?.message || "Failed to load revision items.");
        return;
      }
      setRevisionItems(Array.isArray(res?.data?.items) ? res.data.items : []);
    } catch (err) {
      console.error("Failed to load BOM revision items:", err);
      setModalError(getErrorMessage(err, "Failed to load revision items."));
    } finally {
      setIsLoadingItems(false);
    }
  }, []);

  const editRevisionDetails = useCallback(
    async (revision) => {
      setActionError("");
      try {
        const res = await bomService.getBomRevisionWithItems(revision.id);
        if (res?.isError) {
          setActionError(
            res?.data?.message || "Failed to load BOM revision for editing."
          );
          return;
        }
        setSelectedEditItem(res.data);
        setIsEditOpen(true);
      } catch (err) {
        console.error("Failed to load BOM revision for editing:", err);
        setActionError(
          getErrorMessage(err, "Failed to load BOM revision for editing.")
        );
      }
    },
    [setIsEditOpen, setSelectedEditItem]
  );

  const handleRefreshRevisions = useCallback(() => {
    setActionError("");
    refetch();
  }, [refetch]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedRevision(null);
    setRevisionItems([]);
    setModalError("");
  }, []);

  const title = itemNumber
    ? `BOM Revisions: ${itemNumber}`
    : `BOM Revisions (#${bomId})`;

  const displayError =
    actionError ||
    (loadError
      ? getErrorMessage(loadError, "Failed to load BOM revisions.")
      : "");

  return (
    <SearchDataProvider
      value={{
        data: {
          results: paginatedData,
          totalResults: filteredAndSorted.length,
        },
        limit,
        setLimit,
        page: currentPage,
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
            <div className="d-flex justify-content-end mb-2">
              <Link
                to="/production/boms"
                className="btn btn-outline-dark btn-sm"
                style={{
                  "--bs-btn-color": "#000",
                  "--bs-btn-border-color": "#000",
                  "--bs-btn-hover-color": "#fff",
                  "--bs-btn-hover-bg": "#000",
                  "--bs-btn-hover-border-color": "#000",
                }}
              >
                Back to BOMs
              </Link>
            </div>

            {displayError && (
              <div className="alert alert-danger" role="alert">
                {displayError}
              </div>
            )}

            <DataTableCard
              title={title}
              columns={bomRevisionColumns(
                viewRevisionDetails,
                editRevisionDetails
              )}
            />
          </div>
        </div>

        <BomRevisionModal
          isOpen={isModalOpen}
          toggle={closeModal}
          revision={selectedRevision}
          items={revisionItems}
          itemNumber={itemNumber}
          assemblyNotes={assemblyNotes}
          isLoadingItems={isLoadingItems}
          error={modalError}
        />

        <BomEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={handleRefreshRevisions}
          title="Edit Bom"
        />
      </div>
    </SearchDataProvider>
  );
};

export default BomRevisions;
