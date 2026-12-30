import sidebarMenuList from "../../routing/sidebar.menu";
import SideBarMenuItem from "./SideBarMenuItem";
import authService from "../../../Auth/auth.service";

const filterSubItems = (subItems, userRole) =>
  subItems
    .filter((subItem) => !subItem?.roles || subItem.roles.includes(userRole))
    .map((subItem) =>
      subItem?.subItems?.length > 0
        ? { ...subItem, subItems: filterSubItems(subItem.subItems, userRole) }
        : subItem
    );

const SideBarMenuDev = () => {
  const userRole = authService.userValue?.role;

  return (
    <ul
      className="nav nav-pills flex-column mb-sm-auto mb-0 align-items-center align-items-sm-start w-100"
      id="menu"
    >
      {sidebarMenuList.reduce((acc, item, index) => {
        if (!item.roles?.includes(userRole)) return acc;

        const normalizedItem =
          item?.subItems?.length > 0
            ? {
                ...item,
                subItems: filterSubItems(item.subItems, userRole),
              }
            : item;

        return [
          ...acc,
          <SideBarMenuItem item={normalizedItem} key={`${item.label}-${index}`} />,
        ];
      }, [])}
    </ul>
  );
};

export default SideBarMenuDev;
