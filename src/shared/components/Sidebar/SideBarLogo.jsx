import React from 'react';
import { useNavigate } from 'react-router';

const SideBarLogo = ({ link, children }) => {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => navigate(link)}
      style={{ width: '100%', borderBottom: '0px solid #e8e7e7', cursor: 'pointer' }}
      className="d-flex align-items-center mb-2 me-md-auto mt-3 text-white text-decoration-none justify-content-center"
    >
      {children}
    </div>
  );
};

export default SideBarLogo;
