import { useCallback, useState } from "react";
import transactionTypeService from "./transactionType.service";
import { createTransactionTypeValidate } from "./transactionTypes.validation";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.data?.message ||
  error?.message ||
  fallback;

const TransactionTypeCreateModal = ({
  isOpen,
  toggle,
  handleSubmit,
  title = "Create Transaction Type",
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

      const [validated, validationError] = await createTransactionTypeValidate({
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
        const response = await transactionTypeService.createTransactionType({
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
                response?.data?.message || "Failed to create transaction type.",
            });
          } else {
            setErrors({
              form:
                response?.data?.message || "Failed to create transaction type.",
            });
          }
          return;
        }

        await handleSubmit?.(response?.data);
        closeModal();
      } catch (saveError) {
        console.error("Failed to create transaction type:", saveError);
        setErrors({
          form: getErrorMessage(
            saveError,
            "Failed to create transaction type."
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
      aria-labelledby="transactionTypeCreateModalTitle"
    >
      <div className="modal-dialog">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title" id="transactionTypeCreateModalTitle">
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
              id="transactionTypeCreateForm"
              className="row g-3"
              onSubmit={handleSave}
              noValidate
            >
              <div className="col-md-6">
                <label htmlFor="txnTypeCode" className="form-label">
                  Code <span className="text-danger">*</span>
                </label>
                <input
                  id="txnTypeCode"
                  type="text"
                  maxLength="64"
                  className={`form-control ${errors.code ? "is-invalid" : ""}`}
                  placeholder="e.g. TRANSFER_IN, SCRAP"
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
                <label htmlFor="txnTypeName" className="form-label">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  id="txnTypeName"
                  type="text"
                  maxLength="128"
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="e.g. Transfer In"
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
                <label htmlFor="txnTypeDescription" className="form-label">
                  Description
                </label>
                <textarea
                  id="txnTypeDescription"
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
              form="transactionTypeCreateForm"
              className="btn btn-primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Create Type"}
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

export default TransactionTypeCreateModal;
