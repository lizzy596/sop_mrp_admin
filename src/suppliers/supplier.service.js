import authHttp from "../Auth/authHttp.service";
import queryString from "query-string";

const SUPPLIERS_URL = "/api/suppliers";
const ADDRESSES_URL = "/api/supplier-addresses";
const CONTACTS_URL = "/api/supplier-contacts";
const CERTIFICATIONS_URL = "/api/supplier-certifications";
const SUPPLIER_ITEMS_URL = "/api/supplier-items";

const buildUrl = (baseUrl, params = {}) => {
  const query = queryString.stringify(params, {
    skipNull: true,
    skipEmptyString: true,
  });
  return query ? `${baseUrl}?${query}` : baseUrl;
};

// Suppliers
export function getAllSuppliers(params = {}) {
  return authHttp.get(buildUrl(SUPPLIERS_URL, params));
}

export function getSupplierById(id) {
  return authHttp.get(`${SUPPLIERS_URL}/${id}`);
}

export function createSupplier(payload) {
  return authHttp.post(SUPPLIERS_URL, payload);
}

export function updateSupplier(id, payload) {
  return authHttp.put(`${SUPPLIERS_URL}/${id}`, payload);
}

export function deleteSupplier(id) {
  return authHttp.delete(`${SUPPLIERS_URL}/${id}`);
}

// Supplier Addresses
export function getAllSupplierAddresses(params = {}) {
  return authHttp.get(buildUrl(ADDRESSES_URL, params));
}

export function getSupplierAddressById(id) {
  return authHttp.get(`${ADDRESSES_URL}/${id}`);
}

export function createSupplierAddress(payload) {
  return authHttp.post(ADDRESSES_URL, payload);
}

export function updateSupplierAddress(id, payload) {
  return authHttp.put(`${ADDRESSES_URL}/${id}`, payload);
}

export function deleteSupplierAddress(id) {
  return authHttp.delete(`${ADDRESSES_URL}/${id}`);
}

// Supplier Contacts
export function getAllSupplierContacts(params = {}) {
  return authHttp.get(buildUrl(CONTACTS_URL, params));
}

export function getSupplierContactById(id) {
  return authHttp.get(`${CONTACTS_URL}/${id}`);
}

export function createSupplierContact(payload) {
  return authHttp.post(CONTACTS_URL, payload);
}

export function updateSupplierContact(id, payload) {
  return authHttp.put(`${CONTACTS_URL}/${id}`, payload);
}

export function deleteSupplierContact(id) {
  return authHttp.delete(`${CONTACTS_URL}/${id}`);
}

// Supplier Certifications
export function getAllSupplierCertifications(params = {}) {
  return authHttp.get(buildUrl(CERTIFICATIONS_URL, params));
}

export function getSupplierCertificationById(id) {
  return authHttp.get(`${CERTIFICATIONS_URL}/${id}`);
}

export function createSupplierCertification(payload) {
  return authHttp.post(CERTIFICATIONS_URL, payload);
}

export function updateSupplierCertification(id, payload) {
  return authHttp.put(`${CERTIFICATIONS_URL}/${id}`, payload);
}

export function deleteSupplierCertification(id) {
  return authHttp.delete(`${CERTIFICATIONS_URL}/${id}`);
}

// Supplier Items
export function getAllSupplierItems(params = {}) {
  return authHttp.get(buildUrl(SUPPLIER_ITEMS_URL, params));
}

export function getSupplierItemById(id) {
  return authHttp.get(`${SUPPLIER_ITEMS_URL}/${id}`);
}

export function createSupplierItem(payload) {
  return authHttp.post(SUPPLIER_ITEMS_URL, payload);
}

export function updateSupplierItem(id, payload) {
  return authHttp.put(`${SUPPLIER_ITEMS_URL}/${id}`, payload);
}

export function deleteSupplierItem(id) {
  return authHttp.delete(`${SUPPLIER_ITEMS_URL}/${id}`);
}

const supplierService = {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getAllSupplierAddresses,
  getSupplierAddressById,
  createSupplierAddress,
  updateSupplierAddress,
  deleteSupplierAddress,
  getAllSupplierContacts,
  getSupplierContactById,
  createSupplierContact,
  updateSupplierContact,
  deleteSupplierContact,
  getAllSupplierCertifications,
  getSupplierCertificationById,
  createSupplierCertification,
  updateSupplierCertification,
  deleteSupplierCertification,
  getAllSupplierItems,
  getSupplierItemById,
  createSupplierItem,
  updateSupplierItem,
  deleteSupplierItem,
};

export default supplierService;
