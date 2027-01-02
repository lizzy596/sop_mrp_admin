import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

const PURCHASE_ORDERS_URL = "/api/purchase-orders";
const PURCHASE_ORDER_ITEMS_URL = "/api/purchase-order-items";

const buildUrl = (baseUrl, params = {}) => {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return query ? `${baseUrl}?${query}` : baseUrl;
};

// Purchase Orders
export function getAllPurchaseOrders(params = {}) {
  return authHttp.get(buildUrl(PURCHASE_ORDERS_URL, params));
}

export function getPurchaseOrderById(id) {
  return authHttp.get(`${PURCHASE_ORDERS_URL}/${id}`);
}

export function createPurchaseOrder(payload) {
  return authHttp.post(PURCHASE_ORDERS_URL, payload);
}

export function updatePurchaseOrder(id, payload) {
  return authHttp.put(`${PURCHASE_ORDERS_URL}/${id}`, payload);
}

export function deletePurchaseOrder(id) {
  return authHttp.delete(`${PURCHASE_ORDERS_URL}/${id}`);
}

// Purchase Order Items
export function getAllPurchaseOrderItems(params = {}) {
  return authHttp.get(buildUrl(PURCHASE_ORDER_ITEMS_URL, params));
}

export function getPurchaseOrderItemById(id) {
  return authHttp.get(`${PURCHASE_ORDER_ITEMS_URL}/${id}`);
}

export function createPurchaseOrderItem(payload) {
  return authHttp.post(PURCHASE_ORDER_ITEMS_URL, payload);
}

export function updatePurchaseOrderItem(id, payload) {
  return authHttp.put(`${PURCHASE_ORDER_ITEMS_URL}/${id}`, payload);
}

export function deletePurchaseOrderItem(id) {
  return authHttp.delete(`${PURCHASE_ORDER_ITEMS_URL}/${id}`);
}

const purchaseService = {
  getAllPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
  getAllPurchaseOrderItems,
  getPurchaseOrderItemById,
  createPurchaseOrderItem,
  updatePurchaseOrderItem,
  deletePurchaseOrderItem,
};

export default purchaseService;
