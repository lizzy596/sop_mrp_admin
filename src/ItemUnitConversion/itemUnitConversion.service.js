import authHttp from "../Auth/authHttp.service";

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
  createItemUnitConversion,
  getItemUnitConversions,
  updateItemUnitConversion,
  deleteItemUnitConversion,
};

export default itemUnitConversionService;
