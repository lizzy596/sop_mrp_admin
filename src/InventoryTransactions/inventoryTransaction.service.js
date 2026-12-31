import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function getAllInventoryTransactions(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(
    query ? `/api/inventory-transactions?${query}` : "/api/inventory-transactions"
  );
}

const inventoryTransactionService = {
  getAllInventoryTransactions,
};

export default inventoryTransactionService;
