import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function createItemIntake(params) {
  return authHttp.post("/api/item-intakes", params);
}

export function getAllItemIntakes(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/item-intakes/query?${query}`);
}

export function getItemIntakes(itemNumber, status) {
  const query = queryString.stringify({ itemNumber, status });
  return authHttp.get(`/api/item-intakes?${query}`);
}

export function getItemIntake(id) {
  return authHttp.get(`/api/item-intakes/${id}`);
}

export function updateItemIntake(id, itemIntake) {
  return authHttp.put(`/api/item-intakes/${id}`, itemIntake);
}

export function deleteItemIntake(id) {
  return authHttp.delete(`/api/item-intakes/${id}`);
}

const itemIntakeService = {
  createItemIntake,
  getAllItemIntakes,
  getItemIntakes,
  getItemIntake,
  updateItemIntake,
  deleteItemIntake,
};

export default itemIntakeService;