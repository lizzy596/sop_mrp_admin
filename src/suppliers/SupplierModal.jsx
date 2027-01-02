import { useCallback, useEffect, useState } from "react";
import supplierService from "./supplier.service";
import {
  CERTIFICATION_STATUS_BADGE,
  SUPPLIER_APPROVAL_BADGE,
  SUPPLIER_STATUS_BADGE,
  SUPPLIER_TYPE_BADGE,
  formatDate,
  formatDateTime,
  formatLabel,
  formatOrderDays,
  formatPrice,
} from "./supplier.constants";

const extractList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.content)) return payload.content;
  return [];
};

const displayValue = (value) =>
  value !== null && value !== undefined && String(value).trim() !== ""
    ? String(value)
    : "—";

const SupplierModalContent = ({
  toggle,
  data,
  canManage = false,
  refreshVersion = 0,
  onEditSupplier,
  onAddAddress,
  onEditAddress,
  onDeleteAddress,
  onAddContact,
  onEditContact,
  onDeleteContact,
  onAddCertification,
  onEditCertification,
  onDeleteCertification,
  onAddSupplierItem,
  onEditSupplierItem,
  onDeleteSupplierItem,
}) => {
  const [activeTab, setActiveTab] = useState("overview");
  const [addresses, setAddresses] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [supplierItems, setSupplierItems] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  const loadRelatedRecords = useCallback(async () => {
    if (!data?.id) return;
    setLoadingRelated(true);
    try {
      const params = { supplierId: data.id, page: 1, limit: 100 };
      const [addrRes, contactRes, certRes, itemRes] = await Promise.all([
        supplierService.getAllSupplierAddresses(params),
        supplierService.getAllSupplierContacts(params),
        supplierService.getAllSupplierCertifications(params),
        supplierService.getAllSupplierItems(params),
      ]);
      if (addrRes && !addrRes.isError) setAddresses(extractList(addrRes));
      if (contactRes && !contactRes.isError) setContacts(extractList(contactRes));
      if (certRes && !certRes.isError) setCertifications(extractList(certRes));
      if (itemRes && !itemRes.isError) setSupplierItems(extractList(itemRes));
    } catch (err) {
      console.error("Failed to load supplier related records:", err);
    } finally {
      setLoadingRelated(false);
    }
  }, [data?.id]);

  useEffect(() => {
    loadRelatedRecords();
  }, [loadRelatedRecords, refreshVersion]);

  const statusBadge = SUPPLIER_STATUS_BADGE[data?.status] || "bg-secondary";
  const approvalBadge =
    SUPPLIER_APPROVAL_BADGE[data?.approvalStatus] || "bg-secondary";
  const typeBadge = SUPPLIER_TYPE_BADGE[data?.supplierType] || "bg-secondary";

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0, 0, 0, 0.5)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="supplierModalTitle"
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5
              className="modal-title d-flex align-items-center flex-wrap gap-2"
              id="supplierModalTitle"
            >
              <span>
                Supplier
                {data?.supplierCode ? `: ${data.supplierCode}` : ""}
                {data?.name ? ` — ${data.name}` : ""}
              </span>
              {data?.status && (
                <span className={`badge ${statusBadge}`}>
                  {formatLabel(data.status)}
                </span>
              )}
              {data?.approvalStatus && (
                <span className={`badge ${approvalBadge}`}>
                  {formatLabel(data.approvalStatus)}
                </span>
              )}
              {data?.supplierType && (
                <span className={`badge ${typeBadge}`}>
                  {formatLabel(data.supplierType)}
                </span>
              )}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={toggle}
            />
          </div>

          <div className="modal-body">
            <ul className="nav nav-tabs mb-3" role="tablist">
              <li className="nav-item" role="presentation">
                <button
                  type="button"
                  className={`nav-link ${activeTab === "overview" ? "active" : ""}`}
                  onClick={() => setActiveTab("overview")}
                >
                  Overview
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  type="button"
                  className={`nav-link ${activeTab === "addresses" ? "active" : ""}`}
                  onClick={() => setActiveTab("addresses")}
                >
                  Addresses ({addresses.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  type="button"
                  className={`nav-link ${activeTab === "contacts" ? "active" : ""}`}
                  onClick={() => setActiveTab("contacts")}
                >
                  Contacts ({contacts.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  type="button"
                  className={`nav-link ${activeTab === "certifications" ? "active" : ""}`}
                  onClick={() => setActiveTab("certifications")}
                >
                  Certifications ({certifications.length})
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button
                  type="button"
                  className={`nav-link ${activeTab === "items" ? "active" : ""}`}
                  onClick={() => setActiveTab("items")}
                >
                  Supplier Items ({supplierItems.length})
                </button>
              </li>
            </ul>

            {activeTab === "overview" && (
              <>
                <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                  Identification &amp; Approval
                </h6>
                <div className="row g-3 mb-4">
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">
                      Supplier Code
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.supplierCode)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Name</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.name)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-5">
                    <label className="form-label fw-semibold">Legal Name</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.legalName)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">
                      Approved At
                    </label>
                    <input
                      className="form-control"
                      value={formatDateTime(data?.approvedAt)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label fw-semibold">
                      Approval Notes
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.approvalNotes)}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                  Tax, Account &amp; Online
                </h6>
                <div className="row g-3 mb-4">
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Tax ID</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.taxId)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">
                      Tax Registration #
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.taxRegistrationNumber)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">
                      Account Number
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.accountNumber)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Website</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.website)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Portal URL</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.portalUrl)}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                  Commercial &amp; MRP Defaults
                </h6>
                <div className="row g-3 mb-4">
                  <div className="col-md-2">
                    <label className="form-label fw-semibold">Currency</label>
                    <input
                      className="form-control"
                      value={displayValue(data?.currencyCode)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">
                      Payment Terms
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.paymentTerms)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Incoterms</label>
                    <input
                      className="form-control"
                      value={
                        data?.incoterms
                          ? `${data.incoterms}${data.incotermsLocation ? ` (${data.incotermsLocation})` : ""}`
                          : "—"
                      }
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">
                      Default Shipping Method
                    </label>
                    <input
                      className="form-control"
                      value={displayValue(data?.defaultShippingMethod)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">
                      Min Order Value
                    </label>
                    <input
                      className="form-control"
                      value={formatPrice(
                        data?.minimumOrderValue,
                        data?.currencyCode
                      )}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">
                      Default Lead Time
                    </label>
                    <input
                      className="form-control"
                      value={
                        data?.defaultLeadTimeDays != null
                          ? `${data.defaultLeadTimeDays} days`
                          : "—"
                      }
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Order Days</label>
                    <input
                      className="form-control"
                      value={formatOrderDays(data?.orderDays)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">
                      Receiving Tolerance
                    </label>
                    <input
                      className="form-control"
                      value={
                        data?.receivingTolerancePercent != null
                          ? `${data.receivingTolerancePercent}%`
                          : "—"
                      }
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label fw-semibold">Notes</label>
                    <textarea
                      rows="2"
                      className="form-control"
                      value={displayValue(data?.notes)}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <h6 className="text-muted text-uppercase small fw-semibold mb-2">
                  Audit Information
                </h6>
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Created By</label>
                    <input
                      className="form-control"
                      value={
                        data?.createdByEmail ||
                        (data?.createdByUserId != null
                          ? `User #${data.createdByUserId}`
                          : "—")
                      }
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Created At</label>
                    <input
                      className="form-control"
                      value={formatDateTime(data?.createdAt)}
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Updated By</label>
                    <input
                      className="form-control"
                      value={
                        data?.updatedByEmail ||
                        (data?.updatedByUserId != null
                          ? `User #${data.updatedByUserId}`
                          : "—")
                      }
                      readOnly
                      disabled
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Updated At</label>
                    <input
                      className="form-control"
                      value={formatDateTime(data?.updatedAt)}
                      readOnly
                      disabled
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === "addresses" && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="mb-0">Supplier Addresses</h6>
                  {canManage && onAddAddress && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onAddAddress(data)}
                    >
                      <i className="bi bi-geo-alt-fill me-1" />
                      Add Address
                    </button>
                  )}
                </div>
                {loadingRelated ? (
                  <p className="text-muted">Loading addresses...</p>
                ) : addresses.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Type</th>
                          <th>Label</th>
                          <th>Address</th>
                          <th>Flags</th>
                          {canManage && <th style={{ width: "100px" }}>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {addresses.map((addr) => (
                          <tr key={addr.id}>
                            <td>
                              <span className="badge bg-info text-dark">
                                {formatLabel(addr.addressType)}
                              </span>
                            </td>
                            <td>{addr.label || "—"}</td>
                            <td>
                              <div>{addr.addressLine1}</div>
                              {addr.addressLine2 && <div>{addr.addressLine2}</div>}
                              <small className="text-muted">
                                {[
                                  addr.city,
                                  addr.stateRegion,
                                  addr.postalCode,
                                  addr.countryCode,
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </small>
                            </td>
                            <td>
                              <div className="d-flex gap-1 flex-wrap">
                                {addr.isDefault && (
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                                    Default
                                  </span>
                                )}
                                <span
                                  className={`badge ${addr.isActive ? "bg-success" : "bg-secondary"}`}
                                >
                                  {addr.isActive ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </td>
                            {canManage && (
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    title="Edit address"
                                    onClick={() => onEditAddress?.(addr, data)}
                                  >
                                    <i className="bi bi-pencil" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    title="Delete address"
                                    onClick={() =>
                                      onDeleteAddress?.(addr, loadRelatedRecords)
                                    }
                                  >
                                    <i className="bi bi-trash" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    No addresses recorded for this supplier.
                  </p>
                )}
              </div>
            )}

            {activeTab === "contacts" && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="mb-0">Supplier Contacts</h6>
                  {canManage && onAddContact && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onAddContact(data)}
                    >
                      <i className="bi bi-person-plus-fill me-1" />
                      Add Contact
                    </button>
                  )}
                </div>
                {loadingRelated ? (
                  <p className="text-muted">Loading contacts...</p>
                ) : contacts.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Name</th>
                          <th>Type</th>
                          <th>Email / Phone</th>
                          <th>Flags</th>
                          {canManage && <th style={{ width: "100px" }}>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {contacts.map((contact) => (
                          <tr key={contact.id}>
                            <td>
                              <div className="fw-medium">{contact.name}</div>
                              {contact.jobTitle && (
                                <small className="text-muted">
                                  {contact.jobTitle}
                                </small>
                              )}
                            </td>
                            <td>
                              <span className="badge bg-light text-dark border">
                                {formatLabel(contact.contactType)}
                              </span>
                            </td>
                            <td>
                              <div>{contact.email || "—"}</div>
                              {contact.phone && (
                                <small className="text-muted">
                                  {contact.phone}
                                </small>
                              )}
                            </td>
                            <td>
                              <div className="d-flex gap-1 flex-wrap">
                                {contact.isPrimary && (
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                                    Primary
                                  </span>
                                )}
                                <span
                                  className={`badge ${contact.isActive ? "bg-success" : "bg-secondary"}`}
                                >
                                  {contact.isActive ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </td>
                            {canManage && (
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    title="Edit contact"
                                    onClick={() =>
                                      onEditContact?.(contact, data)
                                    }
                                  >
                                    <i className="bi bi-pencil" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    title="Delete contact"
                                    onClick={() =>
                                      onDeleteContact?.(
                                        contact,
                                        loadRelatedRecords
                                      )
                                    }
                                  >
                                    <i className="bi bi-trash" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    No contacts recorded for this supplier.
                  </p>
                )}
              </div>
            )}

            {activeTab === "certifications" && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="mb-0">Supplier Certifications</h6>
                  {canManage && onAddCertification && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onAddCertification(data)}
                    >
                      <i className="bi bi-patch-check-fill me-1" />
                      Add Certification
                    </button>
                  )}
                </div>
                {loadingRelated ? (
                  <p className="text-muted">Loading certifications...</p>
                ) : certifications.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Type</th>
                          <th>Number / Issuer</th>
                          <th>Dates</th>
                          <th>Status</th>
                          {canManage && <th style={{ width: "100px" }}>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {certifications.map((cert) => {
                          const certBadge =
                            CERTIFICATION_STATUS_BADGE[cert.status] ||
                            "bg-secondary";
                          return (
                            <tr key={cert.id}>
                              <td className="fw-medium">
                                {cert.certificationType}
                              </td>
                              <td>
                                <div>{cert.certificationNumber || "—"}</div>
                                {cert.issuingOrganization && (
                                  <small className="text-muted">
                                    {cert.issuingOrganization}
                                  </small>
                                )}
                              </td>
                              <td>
                                <small>
                                  Issued: {formatDate(cert.issueDate)}
                                  <br />
                                  Expires: {formatDate(cert.expirationDate)}
                                </small>
                              </td>
                              <td>
                                <span className={`badge ${certBadge}`}>
                                  {formatLabel(cert.status)}
                                </span>
                                {cert.verifiedByEmail && (
                                  <div className="small text-muted mt-1">
                                    {cert.verifiedByEmail}
                                  </div>
                                )}
                              </td>
                              {canManage && (
                                <td>
                                  <div className="btn-group btn-group-sm">
                                    <button
                                      type="button"
                                      className="btn btn-outline-secondary"
                                      title="Edit certification"
                                      onClick={() =>
                                        onEditCertification?.(cert, data)
                                      }
                                    >
                                      <i className="bi bi-pencil" />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger"
                                      title="Delete certification"
                                      onClick={() =>
                                        onDeleteCertification?.(
                                          cert,
                                          loadRelatedRecords
                                        )
                                      }
                                    >
                                      <i className="bi bi-trash" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    No certifications recorded for this supplier.
                  </p>
                )}
              </div>
            )}

            {activeTab === "items" && (
              <div>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="mb-0">Supplier Items</h6>
                  {canManage && onAddSupplierItem && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onAddSupplierItem(data)}
                    >
                      <i className="bi bi-plus-circle me-1" />
                      Add Supplier Item
                    </button>
                  )}
                </div>
                {loadingRelated ? (
                  <p className="text-muted">Loading supplier items...</p>
                ) : supplierItems.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Item</th>
                          <th>Supplier Item #</th>
                          <th>Unit Price</th>
                          <th>MOQ / Mult</th>
                          <th>Lead Time</th>
                          <th>Flags</th>
                          {canManage && <th style={{ width: "100px" }}>Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {supplierItems.map((si) => (
                          <tr key={si.id}>
                            <td className="fw-medium">
                              {si.itemNumber || `Item #${si.itemId}`}
                            </td>
                            <td>{si.supplierItemNumber || "—"}</td>
                            <td>
                              {formatPrice(si.unitPrice, si.currencyCode)}
                            </td>
                            <td>
                              {si.minimumOrderQuantity} / {si.orderMultiple}
                            </td>
                            <td>
                              {si.leadTimeDays != null
                                ? `${si.leadTimeDays}d`
                                : "Default"}
                            </td>
                            <td>
                              <div className="d-flex gap-1 flex-wrap">
                                {si.isPreferred && (
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                                    Preferred
                                  </span>
                                )}
                                <span
                                  className={`badge ${si.isActive ? "bg-success" : "bg-secondary"}`}
                                >
                                  {si.isActive ? "Active" : "Inactive"}
                                </span>
                              </div>
                            </td>
                            {canManage && (
                              <td>
                                <div className="btn-group btn-group-sm">
                                  <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    title="Edit supplier item"
                                    onClick={() =>
                                      onEditSupplierItem?.(si, data)
                                    }
                                  >
                                    <i className="bi bi-pencil" />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    title="Delete supplier item"
                                    onClick={() =>
                                      onDeleteSupplierItem?.(
                                        si,
                                        loadRelatedRecords
                                      )
                                    }
                                  >
                                    <i className="bi bi-trash" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    No supplier items linked to this supplier.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer">
            {canManage && onEditSupplier && data?.id != null && (
              <button
                type="button"
                className="btn btn-outline-secondary me-auto"
                onClick={() => {
                  toggle();
                  onEditSupplier(data);
                }}
              >
                Edit Supplier
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={toggle}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SupplierModal = ({ isOpen, data, ...props }) => {
  if (!isOpen) return null;
  const modalKey = `sup-view-${data?.id ?? "none"}`;
  return <SupplierModalContent key={modalKey} data={data} {...props} />;
};

export default SupplierModal;
