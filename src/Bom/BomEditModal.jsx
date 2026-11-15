import React, { useState, useCallback, useEffect } from "react";
import { TextInput } from "../shared/components/InputComponents";
import bomService from "./bom.service"; // Assumes your service methods are defined here

const BomEditModal = ({ isOpen, toggle, parentItem, handleSubmit, title }) => {
  const [errors, setErrors] = useState({});
  const [components, setComponents] = useState([{ childItemId: "", quantity: "" }]);

  // Reset or initialize rows when modal opens/closes or parent changes
  useEffect(() => {
    if (isOpen) {
      setComponents([{ childItemId: "", quantity: "" }]);
      setErrors({});
    }
  }, [isOpen, parentItem]);

  const closeModal = useCallback(() => {
    toggle();
    setComponents([{ childItemId: "", quantity: "" }]);
    setErrors({});
  }, [toggle]);

  const handleAddComponent = () => {
    setComponents((prev) => [...prev, { childItemId: "", quantity: "" }]);
  };

  const handleRemoveComponent = (index) => {
    setComponents((prev) => prev.filter((_, i) => i !== index));
  };

  const handleComponentChange = (index, field, value) => {
    setComponents((prev) => {
      const updated = [...prev];
      updated[index][field] = value;
      return updated;
    });
    setErrors({});
  };

  const handleSaveBom = useCallback(async () => {
    // Basic client-side validation
    for (let i = 0; i < components.length; i++) {
      if (!components[i].childItemId || !components[i].quantity) {
        return setErrors({ general: `Row ${i + 1}: Child Item ID and Quantity are required.` });
      }
    }

    const payload = {
      parentItemId: parentItem?.id,
      components: components.map((c) => ({
        childItemId: Number(c.childItemId),
        quantity: Number(c.quantity),
      })),
    };

    try {
      const res = await bomService.createBatchBoms(payload);

      if (res?.isError) {
        return setErrors({ general: res?.data?.message || "An error occurred while saving BOM." });
      }

      handleSubmit();
      closeModal();
    } catch (error) {
      console.error(error.message);
      setErrors({ general: error.message || "Failed to save BOM records." });
    }
  }, [components, parentItem, handleSubmit, closeModal]);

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
              {title} {parentItem?.itemNumber ? `for ${parentItem.itemNumber}` : ""}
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
            {errors?.general && (
              <div className="alert alert-danger" role="alert">
                {errors.general}
              </div>
            )}
            <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
              <div className="col-md-12 mb-2">
                <label className="form-label fw-bold">Input Components (Child Parts)</label>
              </div>

              {components.map((comp, index) => (
                <div key={index} className="row g-2 align-items-center mb-2 border-bottom pb-2">
                  <div className="col-md-6">
                    <TextInput
                      id={`childItemId-${index}`}
                      label={index === 0 ? "Child Item ID" : ""}
                      placeholder="Enter child item ID"
                      value={comp.childItemId}
                      setValue={(val) => handleComponentChange(index, "childItemId", val)}
                      required={true}
                    />
                  </div>
                  <div className="col-md-4">
                    <TextInput
                      id={`quantity-${index}`}
                      type="number"
                      label={index === 0 ? "Quantity" : ""}
                      placeholder="Quantity"
                      value={comp.quantity}
                      setValue={(val) => handleComponentChange(index, "quantity", val)}
                      required={true}
                    />
                  </div>
                  <div className="col-md-2 text-end">
                    {components.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm mt-4"
                        onClick={() => handleRemoveComponent(index)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="col-md-12 mt-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAddComponent}
                >
                  + Add Component
                </button>
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-primary" onClick={handleSaveBom}>
              Save BOM
            </button>
            <button type="button" className="btn btn-danger" onClick={closeModal}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BomEditModal;