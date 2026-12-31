import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

const BASE_URL = "/api/inventory-adjustments";

export function getAllInventoryAdjustments(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(query ? `${BASE_URL}?${query}` : BASE_URL);
}

export function getInventoryAdjustmentById(id) {
  return authHttp.get(`${BASE_URL}/${id}`);
}

export function createInventoryAdjustment(payload) {
  return authHttp.post(BASE_URL, payload);
}

export function approveInventoryAdjustment(id) {
  return authHttp.post(`${BASE_URL}/${id}/approve`);
}

export function rejectInventoryAdjustment(id, notes = null) {
  return authHttp.post(
    `${BASE_URL}/${id}/reject`,
    notes ? { notes } : {}
  );
}

export function cancelInventoryAdjustment(id, notes = null) {
  return authHttp.post(
    `${BASE_URL}/${id}/cancel`,
    notes ? { notes } : {}
  );
}

export function deleteInventoryAdjustment(id) {
  return authHttp.delete(`${BASE_URL}/${id}`);
}

const inventoryAdjustmentService = {
  getAllInventoryAdjustments,
  getInventoryAdjustmentById,
  createInventoryAdjustment,
  approveInventoryAdjustment,
  rejectInventoryAdjustment,
  cancelInventoryAdjustment,
  deleteInventoryAdjustment,
};

export default inventoryAdjustmentService;
