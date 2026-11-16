import { authService } from "../Auth/auth.service";
import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function createBom(params) {
  return authHttp.post("/api/boms", params);
}

export function createBomItem(bomItem) {
  console.log('create bom service', bomItem)
  return authHttp.post('/api/bomitems/item', bomItem);
}
export function getAllBoms(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/boms?${query}`)
}

export function getBomDetailsById(id) {
  return authHttp.get(`/api/boms/${id}`);
}

export function updateBom(id, bom) {
  return authHttp.put(`/api/boms/${id}`, bom);
}

export function deleteBom(id) {
  return authHttp.delete(`/api/boms/${id}`);
}

export function getTimeSeries(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/boms/timeSeries?${query}`);
}





const bomService = {
  createBom,
  createBomItem,
  getAllBoms,
  getBomDetailsById,
  updateBom,
  deleteBom,
  getTimeSeries,
}

export default bomService;