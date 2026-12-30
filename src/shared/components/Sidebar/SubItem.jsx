import React from 'react';
import { useLocation, useNavigate } from 'react-router';
import MenuIcon from './MenuIcon';

const SubItem = ({ item }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = location.pathname === item.path;

  return (
    <li className="w-100">
      <button
        type="button"
        className={`nav-link sidebar-subitem w-100 ${
          isActive ? 'is-active' : ''
        }`}
        onClick={() => navigate(item.path)}
      >
        <MenuIcon
          icon={item.icon}
          isActive={isActive}
          isActiveIcon={item?.isActiveIcon}
          className="sidebar-subitem-icon"
        />
        <span className="d-none d-sm-inline menu-item-text sidebar-subitem-text">
          {item.label}
        </span>
      </button>
    </li>
  );
};

export default SubItem;
