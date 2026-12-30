import { useCallback, useState } from "react";
import uomService from "./uom.service";
import { createUomValidate } from "./uom.validation";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const UomCreateModal = ({
  isOpen,
  toggle,
  handleSubmit,
  title = "Create Unit of Measure",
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

      const [validated, validationError] = await createUomValidate({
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
        const response = await uomService.createUom({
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
                response?.data?.message || "Failed to create unit of measure.",
            });
          } else {
            setErrors({
              form:
                response?.data?.message || "Failed to create unit of measure.",
            });
          }
          return;
        }

        await handleSubmit?.(response?.data);
        closeModal();
      } catch (saveError) {
        console.error("Failed to create unit of measure:", saveError);
        setErrors({
          form: getErrorMessage(saveError, "Failed to create unit of measure."),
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
      aria-labelledby="uomCreateModalTitle"
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="uomCreateModalTitle">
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
              id="uomCreateForm"
              className="row g-3"
              onSubmit={handleSave}
              noValidate
            >
              <div className="col-md-6">
                <label htmlFor="uomCode" className="form-label">
                  Code <span className="text-danger">*</span>
                </label>
                <input
                  id="uomCode"
                  type="text"
                  maxLength="32"
                  className={`form-control ${errors.code ? "is-invalid" : ""}`}
                  placeholder="e.g. EA, BOX, KG"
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
                    Stored in uppercase (max 32 characters).
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label htmlFor="uomName" className="form-label">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  id="uomName"
                  type="text"
                  maxLength="128"
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="e.g. Each, Box, Kilogram"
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
                <label htmlFor="uomDescription" className="form-label">
                  Description
                </label>
                <textarea
                  id="uomDescription"
                  rows="3"
                  maxLength="255"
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
              form="uomCreateForm"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Create UOM"}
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

export default UomCreateModal;
