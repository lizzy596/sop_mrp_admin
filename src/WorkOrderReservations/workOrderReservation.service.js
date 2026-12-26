import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";



export function getWorkOrderReservations(params) {
  return authHttp.get("/api/work-order-reservations", params);
}

export function getWorkOrderReservationsSummed(params) {
  return authHttp.get("/api/work-order-reservations/sums", params);
}



const workOrderReservationService = {
    getWorkOrderReservations,
    getWorkOrderReservationsSummed
 
};

export default workOrderReservationService;