import authHttp from "../../Auth/authHttp.service";
import queryString from "query-string";

export function getAllLowStockAlerts(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  const url = query
    ? `/api/low-stock-alerts?${query}`
    : "/api/low-stock-alerts";
  return authHttp.get(url);
}

export function getOpenLowStockAlerts() {
  return getAllLowStockAlerts({ openOnly: true });
}

export function resolveLowStockAlert(id, payload = {}) {
  return authHttp.patch(`/api/low-stock-alerts/${id}/resolve`, payload);
}

const lowStockAlertService = {
  getAllLowStockAlerts,
  getOpenLowStockAlerts,
  resolveLowStockAlert,
};

export default lowStockAlertService;