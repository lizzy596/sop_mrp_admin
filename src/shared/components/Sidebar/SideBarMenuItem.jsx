import React, { useState, useEffect } from 'react';
import SubItem from './SubItem';
import MenuIcon from './MenuIcon';
import { useLocation, useNavigate } from 'react-router';

const SideBarMenuItem = ({ item }) => {
  const location = useLocation();
  const currentBase = location.pathname.split('/')[1];
  const navigate = useNavigate();

  const isActive = '/' + currentBase === item.path;
  const hasSubItems = Boolean(item?.subItems?.length);
  const [isOpen, setIsOpen] = useState(isActive);

  useEffect(() => {
    if (isActive) {
      setIsOpen(true);
    }
  }, [isActive]);

  if (!hasSubItems) {
    const isItemActive = location.pathname === item.path;
    return (
      <li className="nav-item menu-item-li w-100">
        <button
          type="button"
          className={`nav-link sidebar-menu-item w-100 ${
            isItemActive ? 'is-active' : ''
          }`}
          onClick={() => navigate(item.path)}
        >
          <MenuIcon
            icon={item.icon}
            isActive={isItemActive}
            isActiveIcon={item?.isActiveIcon}
          />

          <span className="d-none d-sm-inline menu-item-text">
            {item.label}
          </span>
        </button>
      </li>
    );
  }

  return (
    <li className="nav-item menu-item-li w-100">
      <button
        type="button"
        aria-expanded={isOpen}
        className={`nav-link sidebar-menu-item w-100 ${
          isActive ? 'is-active' : ''
        }`}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <MenuIcon
          icon={item.icon}
          isActive={isActive}
          isActiveIcon={item?.isActiveIcon}
        />
        <span className="d-none d-sm-inline menu-item-text">
          {item.label}
        </span>
      </button>
      <ul
        className={`collapse ${isOpen ? 'show' : ''} nav flex-column w-100 sidebar-subitems`}
      >
        {item.subItems.map((subItem, index) => (
          <SubItem item={subItem} key={`${subItem.label}-${index}`} />
        ))}
      </ul>
    </li>
  );
};

export default SideBarMenuItem;

// import React from 'react';
// import SubItem from './SubItem';
// import MenuIcon from './MenuIcon';
// import { useLocation, useNavigate } from 'react-router';

// const SideBarMenuItem = ({ item }) => {
//   const location = useLocation();
//   const currentBase = location.pathname.split('/')[1];
//   const navigate = useNavigate();

//   const isActive = '/' + currentBase === item.path;

//   if (!item?.subItems) {
//     return (
//       <li className="nav-item menu-item-li">
//         <button
//           className={`nav-link align-middle px-0 ${location.pathname === item.path ? 'text-white' : 'text-secondary'
//             }`}
//           onClick={() => navigate(item.path)}
//         >
//           <MenuIcon
//             icon={item.icon}
//             isActive={'/' + currentBase === item.path}
//             isActiveIcon={item?.isActiveIcon}
//           />

//           <span className="ms-2 d-none d-sm-inline menu-item-text">
//             {item.label}
//           </span>
//         </button>
//       </li>
//     );
//   }
//   return (
//     <li>
//       <button
//         className={`nav-link px-0 align-middle ${'/' + currentBase === item.path ? 'text-white' : 'text-secondary'
//           }`}
//         onClick={() => navigate(item.path)}
//       >
//         <MenuIcon icon={item.icon} isActive={'/' + currentBase === item.path} isActiveIcon={item?.isActiveIcon} />
//         <span className="ms-2 d-none d-sm-inline menu-item-text">
//           {item.label}
//         </span>
//       </button>
//       <ul
//         className={`collapse ${'/' + currentBase === item.path ? 'show' : ''
//           } nav flex-column ms-1`}
//       >
//         {item?.subItems?.map((subItem, index) => {
//           return <SubItem item={subItem} key={`${subItem.label}-${index}`} />;
//         })}
//       </ul>
//     </li>
//   );
// };

// export default SideBarMenuItem;
