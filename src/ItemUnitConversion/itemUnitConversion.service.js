import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function getAllItemUnitConversions(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/unit-conversions?${query}`);
}

export function createItemUnitConversion(params) {
  return authHttp.post("/api/unit-conversions", params);
}

export function getItemUnitConversions(itemId) {
  return authHttp.get(`/api/unit-conversions/item/${itemId}`);
}

export function updateItemUnitConversion(id, params) {
  return authHttp.patch(`/api/unit-conversions/${id}`, params);
}

export function deleteItemUnitConversion(id) {
  return authHttp.delete(`/api/unit-conversions/${id}`);
}

const itemUnitConversionService = {
  getAllItemUnitConversions,
  createItemUnitConversion,
  getItemUnitConversions,
  updateItemUnitConversion,
  deleteItemUnitConversion,
};

export default itemUnitConversionService;
