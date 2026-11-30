import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function createWorkOrder(params) {
  return authHttp.post("/api/work-orders", params);
}


export function getAllWorkOrders(params) {
  const query = queryString.stringify(params);
  return authHttp.get(`/api/work-orders?${query}`)
}

export function getWorkOrderById(id) {
  return authHttp.get(`/api/work-orders/${id}`);
}

export function getWorkOrderDetails(id) {
  return authHttp.get(`/api/work-orders/${id}/with-reconciliations`);
}


export function updateWorkOrder(id, workOrder) {
  return authHttp.put(`/api/work-orders/${id}`, workOrder);
}

export function deleteWorkOrder(id) {
  return authHttp.delete(`/api/work-orders/${id}`);
}






const workOrderService = {
  createWorkOrder,
  getAllWorkOrders,
  getWorkOrderById,
  getWorkOrderDetails,
  updateWorkOrder,
  updateWorkOrder,
  deleteWorkOrder,
}

export default workOrderService;