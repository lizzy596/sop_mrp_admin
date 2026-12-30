import { useCallback, useState } from "react";
import codesService from "./varianceCode.service";
import {
  createVarianceCodeValidate,
  updateVarianceCodeValidate,
} from "./varianceCodes.validation";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const VarianceCodeEditModal = ({
  isOpen,
  toggle,
  data,
  handleSubmit,
  onDeleted,
  title,
}) => {
  const isEditing = Boolean(data?.code);

  const [code, setCode] = useState(() => data?.code ?? "");
  const [name, setName] = useState(() => data?.name ?? "");
  const [description, setDescription] = useState(() => data?.description ?? "");
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const closeModal = useCallback(() => {
    setErrors({});
    toggle();
  }, [toggle]);

  const handleSave = useCallback(
    async (event) => {
      event.preventDefault();
      setErrors({});

      const [validated, validationError] = isEditing
        ? await updateVarianceCodeValidate({ name, description })
        : await createVarianceCodeValidate({ code, name, description });

      if (validationError) {
        setErrors({
          [validationError.path || "form"]:
            validationError.message || "Please check the entered values.",
        });
        return;
      }

      setIsSaving(true);
      try {
        const response = isEditing
          ? await codesService.updateVarianceCode(data.code, {
              name: validated.name,
              description: validated.description ?? null,
            })
          : await codesService.createVarianceCode({
              code: validated.code,
              name: validated.name,
              description: validated.description ?? null,
            });

        if (response?.isError) {
          const fallbackMessage = isEditing
            ? "Failed to update variance reason code."
            : "Failed to create variance reason code.";
          const fieldErrors = response?.data?.errors;
          if (fieldErrors && typeof fieldErrors === "object") {
            setErrors({
              ...fieldErrors,
              form: response?.data?.message || fallbackMessage,
            });
          } else {
            setErrors({
              form: response?.data?.message || fallbackMessage,
            });
          }
          return;
        }

        await handleSubmit?.(response?.data, isEditing);
        closeModal();
      } catch (saveError) {
        console.error("Failed to save variance reason code:", saveError);
        setErrors({
          form: getErrorMessage(
            saveError,
            isEditing
              ? "Failed to update variance reason code."
              : "Failed to create variance reason code."
          ),
        });
      } finally {
        setIsSaving(false);
      }
    },
    [closeModal, code, data, description, handleSubmit, isEditing, name]
  );

  const handleDelete = useCallback(async () => {
    if (
      !window.confirm(
        `Delete variance reason code "${data?.code}" (${data?.name})?`
      )
    ) {
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      const response = await codesService.deleteVarianceCode(data.code);
      if (response?.isError) {
        setErrors({
          form:
            response?.data?.message ||
            "Failed to delete variance reason code.",
        });
        return;
      }
      await onDeleted?.(data);
      closeModal();
    } catch (deleteError) {
      console.error("Failed to delete variance reason code:", deleteError);
      setErrors({
        form: getErrorMessage(
          deleteError,
          "Failed to delete variance reason code."
        ),
      });
    } finally {
      setIsSaving(false);
    }
  }, [closeModal, data, onDeleted]);

  return (
    <div
      className={`modal fade ${isOpen ? "show" : ""}`}
      tabIndex="-1"
      style={{ display: isOpen ? "block" : "none" }}
      role="dialog"
      aria-modal={isOpen}
      aria-labelledby="varianceCodeEditModalTitle"
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="varianceCodeEditModalTitle">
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
              id="varianceCodeEditForm"
              className="row g-3"
              onSubmit={handleSave}
              noValidate
            >
              <div className="col-md-6">
                <label htmlFor="varianceCodeInput" className="form-label">
                  Code {!isEditing && <span className="text-danger">*</span>}
                </label>
                <input
                  id="varianceCodeInput"
                  type="text"
                  maxLength="64"
                  className={`form-control ${errors.code ? "is-invalid" : ""}`}
                  placeholder="e.g. SCRAP, DAMAGED"
                  value={code}
                  readOnly={isEditing}
                  disabled={isEditing || isSaving}
                  onChange={(event) => {
                    setCode(event.target.value.toUpperCase());
                    if (errors.code || errors.form) {
                      setErrors((prev) => ({ ...prev, code: "", form: "" }));
                    }
                  }}
                  required={!isEditing}
                />
                {errors.code ? (
                  <div className="invalid-feedback">{errors.code}</div>
                ) : !isEditing ? (
                  <div className="form-text">
                    Stored in uppercase (max 64 characters).
                  </div>
                ) : null}
              </div>

              <div className="col-md-6">
                <label htmlFor="varianceCodeNameInput" className="form-label">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  id="varianceCodeNameInput"
                  type="text"
                  maxLength="128"
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="e.g. Scrap, Damaged"
                  value={name}
                  disabled={isSaving}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (errors.name || errors.form) {
                      setErrors((prev) => ({ ...prev, name: "", form: "" }));
                    }
                  }}
                  required
                />
                {errors.name && (
                  <div className="invalid-feedback">{errors.name}</div>
                )}
              </div>

              <div className="col-12">
                <label
                  htmlFor="varianceCodeDescriptionInput"
                  className="form-label"
                >
                  Description
                </label>
                <textarea
                  id="varianceCodeDescriptionInput"
                  rows="3"
                  maxLength="255"
                  className={`form-control ${errors.description ? "is-invalid" : ""}`}
                  placeholder="Optional description"
                  value={description}
                  disabled={isSaving}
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
                />
                {errors.description && (
                  <div className="invalid-feedback">{errors.description}</div>
                )}
              </div>
            </form>
          </div>
          <div className="modal-footer">
            {isEditing && (
              <button
                type="button"
                className="btn btn-outline-danger me-auto"
                onClick={handleDelete}
                disabled={isSaving}
              >
                Delete Code
              </button>
            )}
            <button
              type="submit"
              form="varianceCodeEditForm"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Code"}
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

export default VarianceCodeEditModal;
