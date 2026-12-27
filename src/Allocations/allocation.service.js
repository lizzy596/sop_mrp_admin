import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

const BASE_URL = "/api/inventory-allocations";

export function createAllocation(request) {
  return authHttp.post(BASE_URL, request);
}

export function getAllAllocations(params = {}) {
  const { limit, ...queryParams } = params;
  if (queryParams.size == null && limit != null) {
    queryParams.size = limit;
  }
  const query = queryString.stringify(queryParams);
  return authHttp.get(query ? `${BASE_URL}?${query}` : BASE_URL);
}

export function getAllocation(id) {
  return authHttp.get(`${BASE_URL}/${id}`);
}

export function getItemConsumptionVariance(itemId) {
  const query = queryString.stringify({ itemId });
  return authHttp.get(`${BASE_URL}/variance?${query}`);
}

export function returnAllocation(id, notes = null) {
  return authHttp.post(`${BASE_URL}/${id}/return`, notes == null ? null : { notes });
}

export function scrapAllocation(id, notes = null) {
  return authHttp.post(`${BASE_URL}/${id}/scrap`, notes == null ? null : { notes });
}

const allocationService = {
  createAllocation,
  getAllAllocations,
  getAllocation,
  getItemConsumptionVariance,
  returnAllocation,
  scrapAllocation,
};

export default allocationService;
