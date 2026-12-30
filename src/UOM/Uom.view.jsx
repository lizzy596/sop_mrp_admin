import { useCallback, useMemo, useState } from "react";
import { useQuery } from "react-query";
import { DataTableCard } from "../shared/components";
import useCreateModal from "../shared/hooks/useCreateModal";
import useDataModal from "../shared/hooks/useDataModal";
import { SearchDataProvider } from "../shared/context/search-context";
import UomCreateModal from "./UomCreateModal";
import UomModal from "./UomModal";
import uomService from "./uom.service";
import uomColumns from "./uom.table";

const extractUomList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const Uom = () => {
  const [search, setSearchState] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("code:asc");
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  const {
    data: rawUoms = [],
    isLoading,
    error: loadError,
    refetch,
  } = useQuery(
    "uoms",
    async () => {
      const response = await uomService.getAllUoms();
      if (response?.isError) {
        throw new Error(
          response?.data?.message || "Failed to load units of measure."
        );
      }
      return extractUomList(response);
    },
    {
      keepPreviousData: true,
    }
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { isCreateOpen, setIsCreateOpen } = useCreateModal();

  const setSearch = useCallback((value) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = rawUoms.filter((uom) => {
      if (!query) return true;
      const haystacks = [uom?.code, uom?.name, uom?.description];
      return haystacks.some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(query)
      );
    });

    if (!sortBy) return filtered;

    const [field, direction = "asc"] = String(sortBy).split(":");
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
  }, [rawUoms, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / limit));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredAndSorted.slice(start, start + limit);
  }, [filteredAndSorted, currentPage, limit]);

  const handleCreated = useCallback(
    async (created) => {
      setActionError("");
      await refetch();
      setActionNotice(
        created?.code
          ? `Unit of measure "${created.code}" created.`
          : "Unit of measure created."
      );
    },
    [refetch]
  );

  const deleteUom = useCallback(
    async (uom) => {
      if (
        !window.confirm(
          `Delete unit of measure "${uom.code}" (${uom.name})?`
        )
      ) {
        return;
      }

      setActionError("");
      setActionNotice("");
      setIsDeleting(true);
      try {
        const response = await uomService.deleteUom(uom.code);
        if (response?.isError) {
          throw new Error(
            response?.data?.message || "Failed to delete unit of measure."
          );
        }

        const refreshed = await refetch();
        const refreshedCount = Array.isArray(refreshed?.data)
          ? refreshed.data.length
          : 0;
        const nextTotalPages = Math.max(1, Math.ceil(refreshedCount / limit));
        if (page > nextTotalPages) {
          setPage(nextTotalPages);
        }
        setActionNotice(`Unit of measure "${uom.code}" deleted.`);
      } catch (error) {
        console.error("Failed to delete unit of measure:", error);
        setActionError(
          getErrorMessage(error, "Failed to delete unit of measure.")
        );
      } finally {
        setIsDeleting(false);
      }
    },
    [limit, page, refetch]
  );

  const displayError =
    actionError ||
    (loadError
      ? getErrorMessage(loadError, "Failed to load units of measure.")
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
      <div className="container-fluid px-2 px-sm-3 px-md-4 mt-3 mt-md-5 min-w-0">
        <div className="row">
          <div className="col-12 col-xl-11 min-w-0">
            {displayError && (
              <div className="alert alert-danger" role="alert">
                {displayError}
              </div>
            )}
            {actionNotice && (
              <div className="alert alert-success" role="status">
                {actionNotice}
              </div>
            )}
            <DataTableCard
              title="Units of Measure"
              columns={uomColumns(setSelectedItem, deleteUom, isDeleting)}
            />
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
                  Create UOM
                </button>
              </div>
            </div>
          </div>
        </div>

        <UomModal
          isOpen={isOpen}
          toggle={() => setIsOpen((previous) => !previous)}
          data={selectedItem}
        />

        <UomCreateModal
          isOpen={isCreateOpen}
          toggle={() => setIsCreateOpen((previous) => !previous)}
          handleSubmit={handleCreated}
          title="Create Unit of Measure"
        />
      </div>
    </SearchDataProvider>
  );
};

export default Uom;
