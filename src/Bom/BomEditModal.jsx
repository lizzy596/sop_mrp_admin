import React, { useState, useEffect } from "react";
import BomItem from "./BomItem";
import bomService from "./bom.service";

const BomEditModal = ({ isOpen, toggle, data, handleSubmit, title }) => {
  const [parentItemNumber, setParentItemNumber] = useState("");
  const [components, setComponents] = useState([]);
  const [error, setError] = useState("");

  // Sync incoming data when modal opens
  useEffect(() => {
    if (data) {
      setParentItemNumber(data?.bom?.productNumber || "");
      // Map existing items to local state format
      setComponents(
        data?.items?.map((item, index) => ({
          id: item.id || index,
          childItemNumber: item.childItemNumber,
          quantity: item.quantity,
          isExisting: true,
        })) || []
      );
    } else {
      setParentItemNumber("");
      setComponents([]);
    }
  }, [data, isOpen]);

  // Add a new empty component row
  const handleAddComponent = () => {
    setComponents([
      ...components,
      { id: Date.now(), childItemNumber: "", quantity: 1, isExisting: false },
    ]);
  };

  // Handle changes in item inputs
  const handleItemChange = (id, field, value) => {
    setComponents(
      components.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  // Handle removing a component (setting quantity to 0 for backend or filtering out)
  const handleRemoveComponent = (id) => {
    setComponents(components.filter((item) => item.id !== id));
  };

  const onSubmitForm = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        parentItemNumber,
        items: components.map(({ childItemNumber, quantity }) => ({
          childItemNumber,
          quantity: Number(quantity),
        })),
      };

      // Call your batch update or create service method here
      await bomService.updateBomItemsBatch(payload);
      handleSubmit(); // Refresh parent table data
      toggle(); // Close modal
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save BOM items");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal fade show"
      tabIndex="-1"
      style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <form onSubmit={onSubmitForm}>
            <div className="modal-header">
              <h5 className="modal-title">{title || "Edit BOM Items"}:{parentItemNumber}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={toggle}
              ></button>
            </div>

            <div className="modal-body">
              {error && <div className="alert alert-danger">{error}</div>}



           <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
  <h6 className="m-0">BOM Components</h6>
  <button
    type="button"
    style={{ borderWidth: '2px', fontWeight: '600' }}
    className="btn btn-sm btn-outline-success"
    onClick={handleAddComponent}
  >
    <i className="bi bi-plus"></i> Add Component
  </button>
</div>

              {components.length > 0 ? (
                components.map((item) => (
                  <BomItem
                    key={item.id}
                    data={item}
                    isEditable={true}
                    onChange={handleItemChange}
                    onRemove={handleRemoveComponent}
                  />
                ))
              ) : (
                <p className="text-muted">No components added yet. Click 'Add Component' to start.</p>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={toggle}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BomEditModal;




// import React, { useState, useCallback, useEffect } from "react";
// import { TextInput } from "../shared/components/InputComponents";
// import bomService from "./bom.service"; // Assumes your service methods are defined here

// const BomEditModal = ({ isOpen, toggle, parentItem, handleSubmit, title }) => {
//   const [errors, setErrors] = useState({});
//   const [components, setComponents] = useState([{ childItemId: "", quantity: "" }]);

//   // Reset or initialize rows when modal opens/closes or parent changes
//   useEffect(() => {
//     if (isOpen) {
//       setComponents([{ childItemId: "", quantity: "" }]);
//       setErrors({});
//     }
//   }, [isOpen, parentItem]);

//   const closeModal = useCallback(() => {
//     toggle();
//     setComponents([{ childItemId: "", quantity: "" }]);
//     setErrors({});
//   }, [toggle]);

//   const handleAddComponent = () => {
//     setComponents((prev) => [...prev, { childItemId: "", quantity: "" }]);
//   };

//   const handleRemoveComponent = (index) => {
//     setComponents((prev) => prev.filter((_, i) => i !== index));
//   };

//   const handleComponentChange = (index, field, value) => {
//     setComponents((prev) => {
//       const updated = [...prev];
//       updated[index][field] = value;
//       return updated;
//     });
//     setErrors({});
//   };

//   const handleSaveBom = useCallback(async () => {
//     // Basic client-side validation
//     for (let i = 0; i < components.length; i++) {
//       if (!components[i].childItemId || !components[i].quantity) {
//         return setErrors({ general: `Row ${i + 1}: Child Item ID and Quantity are required.` });
//       }
//     }

//     const payload = {
//       parentItemId: parentItem?.id,
//       components: components.map((c) => ({
//         childItemId: Number(c.childItemId),
//         quantity: Number(c.quantity),
//       })),
//     };

//     try {
//       const res = await bomService.createBatchBoms(payload);

//       if (res?.isError) {
//         return setErrors({ general: res?.data?.message || "An error occurred while saving BOM." });
//       }

//       handleSubmit();
//       closeModal();
//     } catch (error) {
//       console.error(error.message);
//       setErrors({ general: error.message || "Failed to save BOM records." });
//     }
//   }, [components, parentItem, handleSubmit, closeModal]);

//   return (
//     <div
//       className={`modal fade ${isOpen ? "show" : ""}`}
//       tabIndex="-1"
//       style={{ display: isOpen ? "block" : "none" }}
//     >
//       <div className="modal-dialog modal-lg">
//         <div className="modal-content">
//           <div className="modal-header">
//             <h5 className="modal-title">
//               {title} {parentItem?.bomNumber ? `for ${parentItem.bomNumber}` : ""}
//             </h5>
//             <button
//               type="button"
//               className="btn-close"
//               data-bs-dismiss="modal"
//               aria-label="Close"
//               onClick={closeModal}
//             ></button>
//           </div>
//           <div className="modal-body">
//             {errors?.general && (
//               <div className="alert alert-danger" role="alert">
//                 {errors.general}
//               </div>
//             )}
//             <form className="row g-3" onSubmit={(e) => e.preventDefault()}>
//               <div className="col-md-12 mb-2">
//                 <label className="form-label fw-bold">Input Components (Child Parts)</label>
//               </div>

//               {components.map((comp, index) => (
//                 <div key={index} className="row g-2 align-boms-center mb-2 border-bottom pb-2">
//                   <div className="col-md-6">
//                     <TextInput
//                       id={`childItemId-${index}`}
//                       label={index === 0 ? "Child Item ID" : ""}
//                       placeholder="Enter child bom ID"
//                       value={comp.childItemId}
//                       setValue={(val) => handleComponentChange(index, "childItemId", val)}
//                       required={true}
//                     />
//                   </div>
//                   <div className="col-md-4">
//                     <TextInput
//                       id={`quantity-${index}`}
//                       type="number"
//                       label={index === 0 ? "Quantity" : ""}
//                       placeholder="Quantity"
//                       value={comp.quantity}
//                       setValue={(val) => handleComponentChange(index, "quantity", val)}
//                       required={true}
//                     />
//                   </div>
//                   <div className="col-md-2 text-end">
//                     {components.length > 1 && (
//                       <button
//                         type="button"
//                         className="btn btn-outline-danger btn-sm mt-4"
//                         onClick={() => handleRemoveComponent(index)}
//                       >
//                         Remove
//                       </button>
//                     )}
//                   </div>
//                 </div>
//               ))}

//               <div className="col-md-12 mt-2">
//                 <button
//                   type="button"
//                   className="btn btn-secondary btn-sm"
//                   onClick={handleAddComponent}
//                 >
//                   + Add Component
//                 </button>
//               </div>
//             </form>
//           </div>
//           <div className="modal-footer">
//             <button type="button" className="btn btn-primary" onClick={handleSaveBom}>
//               Save BOM
//             </button>
//             <button type="button" className="btn btn-danger" onClick={closeModal}>
//               Close
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default BomEditModal;