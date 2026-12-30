import authHttp from "../../Auth/authHttp.service";

export function getAllTransactionTypes() {
  return authHttp.get("/api/inventory-transaction-types");
}

export function getTransactionTypeByCode(code) {
  return authHttp.get(
    `/api/inventory-transaction-types/${encodeURIComponent(code)}`
  );
}

export function createTransactionType(params) {
  return authHttp.post("/api/inventory-transaction-types", params);
}

export function deleteTransactionType(code) {
  return authHttp.delete(
    `/api/inventory-transaction-types/${encodeURIComponent(code)}`
  );
}

const transactionTypeService = {
  getAllTransactionTypes,
  getTransactionTypeByCode,
  createTransactionType,
  deleteTransactionType,
};

export default transactionTypeService;
