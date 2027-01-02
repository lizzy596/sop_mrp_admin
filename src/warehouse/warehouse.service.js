import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

const BASE_URL = "/api/warehouses";

export function getAllWarehouses(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(query ? `${BASE_URL}?${query}` : BASE_URL);
}

export function getWarehouseById(id) {
  return authHttp.get(`${BASE_URL}/${id}`);
}

export function createWarehouse(payload) {
  return authHttp.post(BASE_URL, payload);
}

export function updateWarehouse(id, payload) {
  return authHttp.put(`${BASE_URL}/${id}`, payload);
}

export function deleteWarehouse(id) {
  return authHttp.delete(`${BASE_URL}/${id}`);
}

const warehouseService = {
  getAllWarehouses,
  getWarehouseById,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
};

export default warehouseService;
