import React, { useCallback, useEffect, useMemo, useState } from 'react';
import useEditModal from '../shared/hooks/useEditModal';
import { DataTableCard } from '../shared/components';
import ItemEditModal from './ItemEditModal';
import ItemModal from './ItemModal';
import useDataModal from '../shared/hooks/useDataModal';
import useTableData from '../shared/hooks/useTableData';
import itemColumns from './items.table';
import { SearchDataProvider } from '../shared/context/search-context';
import authService from '../Auth/auth.service';
import itemService from './item.service';
import workOrderReservationService from '../WorkOrderReservations/workOrderReservation.service';

const extractRows = (tableData) => {
  if (Array.isArray(tableData)) return tableData;
  if (Array.isArray(tableData?.results)) return tableData.results;
  if (Array.isArray(tableData?.data?.results)) return tableData.data.results;
  if (Array.isArray(tableData?.data)) return tableData.data;
  return [];
};

const Items = () => {
  const role = authService.userValue?.role;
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
  } = useTableData('items', itemService.getAllItems);

  const [reservedTotalsByItemId, setReservedTotalsByItemId] = useState({});

 const loadReservedTotals = useCallback(async (rows) => {
    const ids = [...new Set(rows.map((row) => row?.id).filter((id) => id != null))];
    if (ids.length === 0) {
      setReservedTotalsByItemId({});
      return;
    }

    try {
      const res = await workOrderReservationService.getWorkOrderReservationsSummed({
        status: 'ACTIVE',
        itemIds: ids,
      });
      const rawPayload = res?.data ?? res;
      const list = Array.isArray(rawPayload)
        ? rawPayload
        : Array.isArray(rawPayload?.results)
          ? rawPayload.results
          : Array.isArray(rawPayload?.data)
            ? rawPayload.data
            : [];

      const nextTotals = {};
      for (const entry of list) {
        const itemId = entry?.itemId ?? entry?.item_id;
        if (itemId == null) continue;
        const rawTotal = entry?.totalReservedQty ?? entry?.total_reserved_qty ?? 0;
        const total = Number(rawTotal);
        nextTotals[itemId] = Number.isFinite(total) ? total : 0;
      }

      setReservedTotalsByItemId(nextTotals);
    } catch (error) {
      console.error('Failed to load reserved sums:', error);
      setReservedTotalsByItemId({});
    }
  }, []);

  useEffect(() => {
    let active = true;
    const rows = extractRows(data);

    loadReservedTotals(rows).then(() => {
      if (!active) return;
    });

    return () => {
      active = false;
    };
  }, [data, loadReservedTotals]);

  const enrichedData = useMemo(() => {
    const attachTotals = (rows) =>
      rows.map((row) => ({
        ...row,
        reservedTotal: reservedTotalsByItemId[row?.id] ?? 0,
      }));

    if (Array.isArray(data)) {
      return attachTotals(data);
    }
    if (Array.isArray(data?.results)) {
      return { ...data, results: attachTotals(data.results) };
    }
    if (Array.isArray(data?.data?.results)) {
      return {
        ...data,
        data: { ...data.data, results: attachTotals(data.data.results) },
      };
    }
    if (Array.isArray(data?.data)) {
      return { ...data, data: attachTotals(data.data) };
    }
    return data;
  }, [data, reservedTotalsByItemId]);

  const refreshAll = useCallback(async () => {
    const nextData = await refetch();
    await loadReservedTotals(extractRows(nextData ?? data));
  }, [refetch, loadReservedTotals, data]);

  const deleteById = useCallback(
    async (id) => {
      try {
        await itemService.deleteItem(id);
        await refreshAll();
      } catch (error) {
        console.error('Failed to delete item:', error);
      }
    },
    [refreshAll]
  );

  const updateItemById = useCallback(
    async (id, update) => {
      try {
        await itemService.updateItem(id, update);
        await refreshAll();
      } catch (error) {
        console.error('Failed to update item:', error);
      }
    },
    [refreshAll]
  );

  const { selectedItem, setSelectedItem, isOpen, setIsOpen } = useDataModal();
  const { selectedEditItem, setSelectedEditItem, isEditOpen, setIsEditOpen } = useEditModal();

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
      <div className="container-fluid px-2 px-sm-3 px-md-4 mt-3 mt-md-5 min-w-0">
        <div className="row">
          <div className="col-12 col-xl-11 min-w-0">
            <DataTableCard
              title={'Items'}
              columns={itemColumns(
                setSelectedItem,
                deleteById,
                updateItemById,
                setSelectedEditItem,
                setIsEditOpen
              )}
            />
            {(role === 'admin' || role === 'systemAdmin' || role === 'support') && (
              <div className="row mt-4">
                <div className="col">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSelectedEditItem(null);
                      setIsEditOpen(true);
                    }}
                  >
                    Add Item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <ItemModal
          isOpen={isOpen}
          toggle={() => setIsOpen((prev) => !prev)}
          data={selectedItem}
          title={'Item'}
        />

        <ItemEditModal
          isOpen={isEditOpen}
          toggle={() => setIsEditOpen((prev) => !prev)}
          data={selectedEditItem}
          handleSubmit={refreshAll}
          title={selectedEditItem ? 'Edit Item' : 'Add Item'}
        />
      </div>
    </SearchDataProvider>
  );
};

export default Items;