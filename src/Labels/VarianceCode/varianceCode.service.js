import authHttp from "../../Auth/authHttp.service";

export function getAllVarianceCodes() {
  return authHttp.get("/api/variance-reason-codes");
}

export function getVarianceCodeByCode(code) {
  return authHttp.get(
    `/api/variance-reason-codes/${encodeURIComponent(code)}`
  );
}

export function createVarianceCode(params) {
  return authHttp.post("/api/variance-reason-codes", params);
}

export function updateVarianceCode(code, params) {
  return authHttp.put(
    `/api/variance-reason-codes/${encodeURIComponent(code)}`,
    params
  );
}

export function deleteVarianceCode(code) {
  return authHttp.delete(
    `/api/variance-reason-codes/${encodeURIComponent(code)}`
  );
}

const codesService = {
  getAllVarianceCodes,
  getVarianceCodeByCode,
  createVarianceCode,
  updateVarianceCode,
  deleteVarianceCode,
};

export default codesService;
