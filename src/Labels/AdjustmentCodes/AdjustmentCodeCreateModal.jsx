import { useCallback, useState } from "react";
import adjustmentCodeService from "./adjustmentCode.service";
import { createAdjustmentCodeValidate } from "./adjustmentCodes.validation";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const AdjustmentCodeCreateModal = ({
  isOpen,
  toggle,
  handleSubmit,
  title = "Create Adjustment Reason Code",
}) => {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = useCallback(() => {
    setCode("");
    setName("");
    setDescription("");
    setErrors({});
  }, []);

  const closeModal = useCallback(() => {
    resetForm();
    toggle();
  }, [resetForm, toggle]);

  const handleSave = useCallback(
    async (event) => {
      event.preventDefault();
      setErrors({});

      const [validated, validationError] = await createAdjustmentCodeValidate({
        code,
        name,
        description,
      });

      if (validationError) {
        setErrors({
          [validationError.path || "form"]:
            validationError.message || "Please check the entered values.",
        });
        return;
      }

      setIsSaving(true);
      try {
        const response = await adjustmentCodeService.createAdjustmentCode({
          code: validated.code,
          name: validated.name,
          description: validated.description ?? null,
        });

        if (response?.isError) {
          const fieldErrors = response?.data?.errors;
          if (fieldErrors && typeof fieldErrors === "object") {
            setErrors({
              ...fieldErrors,
              form:
                response?.data?.message ||
                "Failed to create adjustment reason code.",
            });
          } else {
            setErrors({
              form:
                response?.data?.message ||
                "Failed to create adjustment reason code.",
            });
          }
          return;
        }

        await handleSubmit?.(response?.data);
        closeModal();
      } catch (saveError) {
        console.error("Failed to create adjustment reason code:", saveError);
        setErrors({
          form: getErrorMessage(
            saveError,
            "Failed to create adjustment reason code."
          ),
        });
      } finally {
        setIsSaving(false);
      }
    },
    [closeModal, code, description, handleSubmit, name]
  );

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
      role="dialog"
      aria-modal={isOpen}
      aria-labelledby="adjustmentCodeCreateModalTitle"
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="adjustmentCodeCreateModalTitle">
              {title}
            </h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={closeModal}
              disabled={isSaving}
            />
          </div>
          <div className="modal-body">
            {errors.form && (
              <div className="alert alert-danger" role="alert">
                {errors.form}
              </div>
            )}
            <form
              id="adjustmentCodeCreateForm"
              className="row g-3"
              onSubmit={handleSave}
              noValidate
            >
              <div className="col-md-6">
                <label htmlFor="adjCodeInput" className="form-label">
                  Code <span className="text-danger">*</span>
                </label>
                <input
                  id="adjCodeInput"
                  type="text"
                  maxLength="64"
                  className={`form-control ${errors.code ? "is-invalid" : ""}`}
                  placeholder="e.g. STOCK_COUNT, DAMAGED_INVENTORY"
                  value={code}
                  onChange={(event) => {
                    setCode(event.target.value.toUpperCase());
                    if (errors.code || errors.form) {
                      setErrors((prev) => ({ ...prev, code: "", form: "" }));
                    }
                  }}
                  disabled={isSaving}
                  required
                />
                {errors.code ? (
                  <div className="invalid-feedback">{errors.code}</div>
                ) : (
                  <div className="form-text">
                    Stored in uppercase (max 64 characters).
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="adjCodeNameInput" className="form-label">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  id="adjCodeNameInput"
                  type="text"
                  maxLength="128"
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="e.g. Stock Count"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name || errors.form) {
                      setErrors((prev) => ({ ...prev, name: "", form: "" }));
                    }
                  }}
                  disabled={isSaving}
                  required
                />
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>

              <div className="col-12">
                <label htmlFor="adjCodeDescriptionInput" className="form-label">
                  Description
                </label>
                <textarea
                  id="adjCodeDescriptionInput"
                  rows="3"
                  maxLength="500"
                  className={`form-control ${errors.description ? "is-invalid" : ""}`}
                  placeholder="Optional description"
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    if (errors.description || errors.form) {
                      setErrors((prev) => ({
                        ...prev,
                        description: "",
                        form: "",
                      }));
                    }
                  }}
                  disabled={isSaving}
                />
                {errors.description && (
                  <div className="invalid-feedback">{errors.description}</div>
                )}
              </div>
            </form>
          </div>
          <div className="modal-footer">
            <button
              type="submit"
              form="adjustmentCodeCreateForm"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Create Adjustment Code"}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={closeModal}
              disabled={isSaving}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdjustmentCodeCreateModal;
