import React, { useState, useCallback, useEffect, useMemo } from "react";
import { TextInput } from "../shared/components/InputComponents";
import {
  createItemIntakeValidate,
  updateItemIntakeValidate,
} from "./itemIntake.validation";
import itemIntakeService from "./itemIntake.service";
import itemService from "../Item/item.service";
import authService from "../Auth/auth.service";
import {
  DEFAULT_UNIT_OF_MEASURE,
  INTAKE_STATUS_OPTIONS,
  DEFAULT_INTAKE_STATUS,
} from "./itemIntake.constants";

const formatDateInput = (value) => {
  if (!value) {
    return "";
  }
  return String(value).slice(0, 10);
};

const extractItemsList = (response) => {
  const payload = response?.data ?? response;
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.results)) {
    return payload.results;
  }
  if (Array.isArray(payload?.content)) {
    return payload.content;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  if (Array.isArray(payload?.items)) {
    return payload.items;
  }
  return [];
};

const ItemIntakeEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [itemOptions, setItemOptions] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemNumber, setItemNumber] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitOfMeasure, setUnitOfMeasure] = useState(DEFAULT_UNIT_OF_MEASURE);
  const [status, setStatus] = useState(DEFAULT_INTAKE_STATUS);
  const [lotNumber, setLotNumber] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const selectedItem = useMemo(
    () => itemOptions.find((item) => item?.itemNumber === itemNumber) || null,
    [itemOptions, itemNumber]
  );

  const resetForm = useCallback(() => {
    setItemNumber("");
    setQuantity("1");
    setUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    setStatus(DEFAULT_INTAKE_STATUS);
    setLotNumber("");
    setSerialNumber("");
    setExpirationDate("");
    setDescription("");
    setNotes("");
    setErrors({});
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let active = true;
    const loadItems = async () => {
      setIsLoadingItems(true);
      try {
        const res = await itemService.getAllItems({ page: 1, limit: 1000 });
        if (!active) {
          return;
        }
        const list = extractItemsList(res);
        setItemOptions(list);
      } catch (error) {
        console.error("Failed to load item numbers:", error);
        if (active) {
          setItemOptions([]);
        }
      } finally {
        if (active) {
          setIsLoadingItems(false);
        }
      }
    };

    loadItems();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (data) {
      setItemNumber(data?.itemNumber || "");
      setQuantity(
        data?.quantity !== undefined && data?.quantity !== null ? String(data.quantity) : "1"
      );
      setUnitOfMeasure(data?.unitOfMeasure || DEFAULT_UNIT_OF_MEASURE);
      setStatus(data?.status || DEFAULT_INTAKE_STATUS);
      setLotNumber(data?.lotNumber || "");
      setSerialNumber(data?.serialNumber || "");
      setExpirationDate(formatDateInput(data?.expirationDate));
      setDescription(data?.description || "");
      setNotes(data?.notes || "");
    } else {
      resetForm();
    }
    setErrors({});
  }, [data, isOpen, resetForm]);

  useEffect(() => {
    if (!itemNumber) {
      if (!data?.id) {
        setUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
      }
      return;
    }

    if (selectedItem?.unitOfMeasure) {
      setUnitOfMeasure(selectedItem.unitOfMeasure);
    } else if (data?.unitOfMeasure) {
      setUnitOfMeasure(data.unitOfMeasure);
    } else {
      setUnitOfMeasure(DEFAULT_UNIT_OF_MEASURE);
    }
  }, [itemNumber, selectedItem, data]);

  const closeModal = useCallback(() => {
    toggle();
    resetForm();
  }, [toggle, resetForm]);

  const handleSave = useCallback(async () => {
    const currentUserId = authService.userValue?.id ?? null;
    const resolvedReceivedBy =
      currentUserId !== null && currentUserId !== undefined
        ? Number(currentUserId)
        : data?.receivedBy !== undefined && data?.receivedBy !== null
          ? Number(data.receivedBy)
          : null;

    const effectiveUnitOfMeasure =
      selectedItem?.unitOfMeasure || unitOfMeasure || DEFAULT_UNIT_OF_MEASURE;

    const payload = {
      itemNumber,
      quantity: quantity === "" ? "" : Number(quantity),
      unitOfMeasure: effectiveUnitOfMeasure,
      status,
      lotNumber: lotNumber.trim() || null,
      serialNumber: serialNumber.trim() || null,
      expirationDate: expirationDate || null,
      description: description.trim() || null,
      notes: notes.trim() || null,
      receivedBy: resolvedReceivedBy,
    };

    const validateFn = data?.id ? updateItemIntakeValidate : createItemIntakeValidate;
    const [value, err] = await validateFn(payload);
    if (err) {
      return setErrors({ [err.path]: err?.message || "Invalid field value" });
    }

    const formattedPayload = {
      ...value,
      unitOfMeasure: effectiveUnitOfMeasure,
      expirationDate: value.expirationDate
        ? new Date(value.expirationDate).toISOString().slice(0, 10)
        : null,
    };

    try {
      const res = data?.id
        ? await itemIntakeService.updateItemIntake(data.id, formattedPayload)
        : await itemIntakeService.createItemIntake(formattedPayload);

      if (res?.isError) {
        return setErrors({
          itemNumber: res?.data?.message || "Failed to save item intake",
        });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      console.error("Failed to save item intake:", error);
      setErrors({ itemNumber: error?.message || "Unexpected error occurred" });
    }
  }, [
    itemNumber,
    quantity,
    unitOfMeasure,
    selectedItem,
    status,
    lotNumber,
    serialNumber,
    expirationDate,
    description,
    notes,
    data,
    handleSubmit,
    closeModal,
  ]);

  const hasCurrentItemInOptions =
    !itemNumber || itemOptions.some((item) => item?.itemNumber === itemNumber);

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {title} {data?.id ? `#${data.id}` : ""}
            </h5>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              onClick={closeModal}
            ></button>
          </div>
          <div className="modal-body">
            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-6">
                <label htmlFor="intakeItemNumberId" className="form-label">
                  Item Number <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeItemNumberId"
                  className={`form-select ${errors?.itemNumber ? "is-invalid" : ""}`}
                  value={itemNumber}
                  disabled={isLoadingItems}
                  onChange={(e) => {
                    setItemNumber(e.target.value);
                    setErrors({});
                  }}
                >
                  <option value="">
                    {isLoadingItems ? "Loading items..." : "Select item number"}
                  </option>
                  {!hasCurrentItemInOptions && (
                    <option value={itemNumber}>{itemNumber}</option>
                  )}
                  {itemOptions.map((item) => (
                    <option
                      key={item?.id ?? item?.itemNumber}
                      value={item?.itemNumber}
                    >
                      {item?.itemNumber}
                      {item?.description ? ` - ${item.description}` : ""}
                    </option>
                  ))}
                </select>
                {errors?.itemNumber && (
                  <div className="invalid-feedback">{errors.itemNumber}</div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="intakeStatusId" className="form-label">
                  Status <span className="text-danger">*</span>
                </label>
                <select
                  id="intakeStatusId"
                  className={`form-select ${errors?.status ? "is-invalid" : ""}`}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setErrors({});
                  }}
                >
                  {INTAKE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {errors?.status && (
                  <div className="invalid-feedback">{errors.status}</div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeQuantityId"}
                  type={"number"}
                  label={"Quantity"}
                  placeholder={"Enter quantity"}
                  errors={errors?.quantity}
                  required={true}
                  value={quantity}
                  setValue={setQuantity}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="intakeUnitOfMeasureId" className="form-label">
                  Unit of Measure
                </label>
                <input
                  id="intakeUnitOfMeasureId"
                  type="text"
                  readOnly
                  className={`form-control-plaintext border rounded px-3 py-2 bg-light ${
                    errors?.unitOfMeasure ? "is-invalid" : ""
                  }`}
                  value={unitOfMeasure}
                />
                {errors?.unitOfMeasure && (
                  <div className="invalid-feedback">{errors.unitOfMeasure}</div>
                )}
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeLotNumberId"}
                  label={"Lot Number"}
                  placeholder={"Enter lot number"}
                  errors={errors?.lotNumber}
                  value={lotNumber}
                  setValue={setLotNumber}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <TextInput
                  id={"intakeSerialNumberId"}
                  label={"Serial Number"}
                  placeholder={"Enter serial number"}
                  errors={errors?.serialNumber}
                  value={serialNumber}
                  setValue={setSerialNumber}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="intakeExpirationDateId" className="form-label">
                  Expiration Date
                </label>
                <input
                  id="intakeExpirationDateId"
                  type="date"
                  className={`form-control ${errors?.expirationDate ? "is-invalid" : ""}`}
                  value={expirationDate}
                  onChange={(e) => {
                    setExpirationDate(e.target.value);
                    setErrors({});
                  }}
                />
                {errors?.expirationDate && (
                  <div className="invalid-feedback">{errors.expirationDate}</div>
                )}
              </div>

              <div className="col-md-12">
                <TextInput
                  id={"intakeDescriptionId"}
                  label={"Description"}
                  placeholder={"Optional description"}
                  errors={errors?.description}
                  value={description}
                  setValue={setDescription}
                  onFocus={() => setErrors({})}
                />
              </div>

              <div className="col-md-12">
                <label htmlFor="intakeNotesId" className="form-label">
                  Notes
                </label>
                <textarea
                  id="intakeNotesId"
                  rows="2"
                  className={`form-control ${errors?.notes ? "is-invalid" : ""}`}
                  placeholder={"Optional notes"}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setErrors({});
                  }}
                />
                {errors?.notes && (
                  <div className="invalid-feedback">{errors.notes}</div>
                )}
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={closeModal}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemIntakeEditModal;