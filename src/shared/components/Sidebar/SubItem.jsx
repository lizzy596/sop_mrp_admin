import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import MenuIcon from "./MenuIcon";

const isItemOrDescendantActive = (item, pathname) => {
  if (item?.path && pathname === item.path) return true;
  if (Array.isArray(item?.subItems)) {
    return item.subItems.some((child) =>
      isItemOrDescendantActive(child, pathname)
    );
  }
  return false;
};

const SubItem = ({ item }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const hasSubItems = Boolean(item?.subItems?.length);
  const isDescendantActive = isItemOrDescendantActive(item, location.pathname);
  const [openState, setOpenState] = useState(() => ({
    open: isDescendantActive,
    lastActive: isDescendantActive,
  }));

  const isOpen =
    isDescendantActive && !openState.lastActive ? true : openState.open;

  if (hasSubItems) {
    return (
      <li className="w-100">
        <button
          type="button"
          aria-expanded={isOpen}
          className={`nav-link sidebar-subitem w-100 ${
            isDescendantActive ? "is-active" : ""
          }`}
          onClick={() =>
            setOpenState({ open: !isOpen, lastActive: isDescendantActive })
          }
        >
          <MenuIcon
            icon={item.icon}
            isActive={isDescendantActive}
            isActiveIcon={item?.isActiveIcon}
            className="sidebar-subitem-icon"
          />
          <span className="d-none d-sm-inline menu-item-text sidebar-subitem-text">
            {item.label}
          </span>
        </button>
        <ul
          className={`collapse ${isOpen ? "show" : ""} nav flex-column w-100 sidebar-subitems`}
        >
          {item.subItems.map((subItem, index) => (
            <SubItem item={subItem} key={`${subItem.label}-${index}`} />
          ))}
        </ul>
      </li>
    );
  }

  const isActive = location.pathname === item.path;

  return (
    <li className="w-100">
      <button
        type="button"
        className={`nav-link sidebar-subitem w-100 ${
          isActive ? "is-active" : ""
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
