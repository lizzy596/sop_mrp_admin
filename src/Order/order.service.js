import { authService } from "../Auth/auth.service";
import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function getOrder(id) {
  return authHttp.get(`/api/orders/${id}`);
}

export function getHardwareByMac(macAddress) {
  return authHttp.get(`/api/hardware/mac/${macAddress}`);
}

export function createHU(hardwareUnit) {
  return authHttp.post('/api/hardware-units', hardwareUnit);
}








const orderService = {
  getOrder,
  getHardwareByMac,
  createHU
 
 
}

export default orderService;