import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

export function getAllUoms(params = {}) {
  const query = queryString.stringify(
    {
      page: 1,
      limit: 40,
      sortBy: "code",
      sortDir: "ASC",
      ...params,
    },
    { skipNull: true, skipEmptyString: true }
  );
  return authHttp.get(`/api/units-of-measure?${query}`);
}

export function getUomByCode(code) {
  return authHttp.get(`/api/units-of-measure/${encodeURIComponent(code)}`);
}

export function createUom(params) {
  return authHttp.post("/api/units-of-measure", params);
}

export function deleteUom(code) {
  return authHttp.delete(`/api/units-of-measure/${encodeURIComponent(code)}`);
}

const uomService = {
  getAllUoms,
  getUomByCode,
  createUom,
  deleteUom,
};

export default uomService;
