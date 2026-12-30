import authHttp from "../../Auth/authHttp.service";

export function getAllAdjustmentCodes() {
  return authHttp.get("/api/adjustment-reason-codes");
}

export function getAdjustmentCodeByCode(code) {
  return authHttp.get(
    `/api/adjustment-reason-codes/${encodeURIComponent(code)}`
  );
}

export function createAdjustmentCode(params) {
  return authHttp.post("/api/adjustment-reason-codes", params);
}

export function deleteAdjustmentCode(code) {
  return authHttp.delete(
    `/api/adjustment-reason-codes/${encodeURIComponent(code)}`
  );
}

const adjustmentCodeService = {
  getAllAdjustmentCodes,
  getAdjustmentCodeByCode,
  createAdjustmentCode,
  deleteAdjustmentCode,
};

export default adjustmentCodeService;
