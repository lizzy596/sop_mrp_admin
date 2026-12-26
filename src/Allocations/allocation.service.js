import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function createAllocation(params) {
  return authHttp.post("/api/inventory-allocations", params);
}

export function getAllAllocations(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/inventory-allocations?${query}`);
}

export function getAllocation(id) {
  return authHttp.get(`/api/inventory-allocations/${id}`);
}

export function updateAllocation(id, allocation) {
  return authHttp.put(`/api/inventory-allocations/${id}`, allocation);
}

export function deleteAllocation(id) {
  return authHttp.delete(`/api/inventory-allocations/${id}`);
}

const allocationService = {
  createAllocation,
  getAllAllocations,
  getAllocation,
  updateAllocation,
  deleteAllocation,
};

export default allocationService;