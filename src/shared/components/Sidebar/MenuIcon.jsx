import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const MenuIcon = ({ icon, isActive, isActiveIcon, className = '' }) => {
  const resolvedIcon = isActive && isActiveIcon ? isActiveIcon : icon;

  if (!resolvedIcon) {
    return null;
  }

  return (
    <FontAwesomeIcon
      icon={resolvedIcon}
      fixedWidth
      className={`sidebar-menu-icon ${className}`.trim()}
    />
  );
};

export default MenuIcon;
