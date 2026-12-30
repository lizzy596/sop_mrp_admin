import authHttp from "../Auth/authHttp.service";

export function getAllUoms() {
  return authHttp.get("/api/units-of-measure");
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
