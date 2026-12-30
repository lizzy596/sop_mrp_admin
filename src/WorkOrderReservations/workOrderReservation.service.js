import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function getWorkOrderReservations(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(
    query ? `/api/work-order-reservations?${query}` : "/api/work-order-reservations"
  );
}

export function getReservedQtySum(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(
    query
      ? `/api/work-order-reservations/sum?${query}`
      : "/api/work-order-reservations/sum"
  );
}

export function getWorkOrderReservationsSummed(params = {}) {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return authHttp.get(
    query
      ? `/api/work-order-reservations/sums?${query}`
      : "/api/work-order-reservations/sums"
  );
}

const workOrderReservationService = {
  getWorkOrderReservations,
  getReservedQtySum,
  getWorkOrderReservationsSummed,
};

export default workOrderReservationService;
