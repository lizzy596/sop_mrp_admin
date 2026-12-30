import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function createBom(params) {
  return authHttp.post("/api/boms", params);
}

export function createBomItem(bomItem) {
  return authHttp.post("/api/bomitems/item", bomItem);
}

export function createBomItemsBatch(batchBomItems) {
  console.log('BATCH bom items', batchBomItems)
  return authHttp.post("/api/bomitems/batch", batchBomItems);
}

export function getAllBoms(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/boms?${query}`);
}

export function getBomById(id) {
  return authHttp.get(`/api/boms/${id}`);
}

export function getBomByItemId(itemId) {
  return authHttp.get(`/api/boms/${itemId}/bom`);
}

export function updateBomItem(id, bomItem) {
  return authHttp.put(`/api/bomitems/${id}`, bomItem);
}

export function deleteBomItem(id) {
  return authHttp.delete(`/api/bomitems/${id}`);
}

export function updateBom(id, bom) {
  return authHttp.put(`/api/boms/${id}`, bom);
}

export function deleteBom(id) {
  return authHttp.delete(`/api/boms/${id}`);
}

export function getBomRevisions(bomId) {
  return authHttp.get(`/api/boms/${bomId}/revisions`);
}

export function getBomRevisionWithItems(revisionId) {
  return authHttp.get(`/api/boms/revisions/${revisionId}`);
}

export function createBomRevision(bomId, params = {}) {
  return authHttp.post(`/api/boms/${bomId}/revisions`, params);
}

export function activateBomRevision(revisionId) {
  return authHttp.post(`/api/boms/revisions/${revisionId}/activate`);
}

export function deleteBomRevision(revisionId) {
  return authHttp.delete(`/api/boms/revisions/${revisionId}`);
}

export function getTimeSeries(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/boms/timeSeries?${query}`);
}

const bomService = {
  createBom,
  createBomItem,
  createBomItemsBatch,
  getAllBoms,
  getBomById,
  getBomByItemId,
  updateBom,
  updateBomItem,
  deleteBom,
  deleteBomItem,
  getBomRevisions,
  getBomRevisionWithItems,
  createBomRevision,
  activateBomRevision,
  deleteBomRevision,
  getTimeSeries,
};

export default bomService;