import { useEffect, useMemo, useState } from "react";
import { DataTableCard } from "../shared/components";
import useDataModal from "../shared/hooks/useDataModal";
import useTableData from "../shared/hooks/useTableData";
import { SearchDataProvider } from "../shared/context/search-context";
import itemService from "../Item/item.service";
import transactionTypeService from "../Labels/TransactionTypes/transactionType.service";
import userService from "../User/user.service";
import InventoryTransactionModal from "./InventoryTransactionModal";
import inventoryTransactionService from "./inventoryTransaction.service";
import inventoryTransactionColumns from "./inventoryTransactions.table";

const SOURCE_DOCUMENT_TYPES = [
  "ITEM_INTAKE",
  "WORK_ORDER",
  "INVENTORY_ALLOCATION",
  "INVENTORY_ADJUSTMENT",
];

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const InventoryTransactions = () => {
  const [typeFilter, setTypeFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [transactionTypes, setTransactionTypes] = useState([]);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);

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
  } = useTableData(
    "inventoryTransactions",
    inventoryTransactionService.getAllInventoryTransactions
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();

  useEffect(() => {
    setFilter({
      transactionTypeCode: typeFilter || undefined,
      sourceDocumentType: sourceFilter || undefined,
      itemId: itemFilter || undefined,
    });
  }, [typeFilter, sourceFilter, itemFilter, setFilter]);

  useEffect(() => {
    let active = true;
    const loadReferenceData = async () => {
      try {
        const [typesRes, itemsRes, usersRes] = await Promise.all([
          transactionTypeService.getAllTransactionTypes(),
          itemService.getAllItems({ page: 1, limit: 1000 }),
          userService.getAllUsers({ page: 1, limit: 1000 }),
        ]);
        if (!active) return;

        if (typesRes && !typesRes.isError) {
          setTransactionTypes(extractList(typesRes));
        }
        if (itemsRes && !itemsRes.isError) {
          setItems(extractList(itemsRes));
        }
        if (usersRes && !usersRes.isError) {
          setUsers(extractList(usersRes));
        }
      } catch (err) {
        console.error(
          "Failed to load reference data for inventory transactions:",
          err
        );
      }
    };

    loadReferenceData();
    return () => {
      active = false;
    };
  }, []);

  const itemLookup = useMemo(
    () =>
      Object.fromEntries(
        items
          .filter((item) => item?.id != null)
          .map((item) => [item.id, item.itemNumber ?? `Item #${item.id}`])
      ),
    [items]
  );

  const userLookup = useMemo(
    () =>
      Object.fromEntries(
        users
          .filter((user) => user?.id != null)
          .map((user) => [user.id, user.email ?? `User #${user.id}`])
      ),
    [users]
  );

  const hasFilters = Boolean(typeFilter || sourceFilter || itemFilter);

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
            <div className="row g-2 mb-3 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="txnTypeFilter" className="form-label">
                  Transaction Type
                </label>
                <select
                  id="txnTypeFilter"
                  className="form-select"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Transaction Types</option>
                  {transactionTypes.map((type) => (
                    <option key={type.code} value={type.code}>
                      {type.name ? `${type.name} (${type.code})` : type.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="txnSourceFilter" className="form-label">
                  Source Document
                </label>
                <select
                  id="txnSourceFilter"
                  className="form-select"
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Sources</option>
                  {SOURCE_DOCUMENT_TYPES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="txnItemFilter" className="form-label">
                  Item
                </label>
                <select
                  id="txnItemFilter"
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
                    setTypeFilter("");
                    setSourceFilter("");
                    setItemFilter("");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <DataTableCard
              title="Inventory Transactions"
              columns={inventoryTransactionColumns(
                setSelectedItem,
                itemLookup,
                userLookup
              )}
            />
          </div>
        </div>

        <InventoryTransactionModal
          isOpen={isOpen}
          toggle={() => setIsOpen((previous) => !previous)}
          data={selectedItem}
          itemLookup={itemLookup}
          userLookup={userLookup}
        />
      </div>
    </SearchDataProvider>
  );
};

export default InventoryTransactions;
