const sidebarMenuList = [
  // {
  //   label: "Main",
  //   path: "/dashboard",
  //   icon: "broadcast",
  //   isActiveIcon: "broadcast-pin",
  //   roles: ["systemAdmin", "admin"],
  // },
  // {
  //   label: "Users",
  //   path: "/users",
  //   icon: "people",
  //   roles: ["systemAdmin", "admin"],
  // },
    {
    label: "Inventory",
    path: "/inventory",
    icon: "cart",
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Items",
        path: "/inventory/items",
        icon: "bucket",
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Item Intake",
        path: "/inventory/item-intake",
        icon: "file-earmark-ruled",
        roles: ["systemAdmin", "admin"],
      },
        {
    label: "Boms",
    path: "/inventory/boms",
    icon: "file-post",
    roles: ["systemAdmin", "admin"],
  },
    ],
  },

  {
    label: "WorkOrders",
    path: "/workorders",
    icon: "file-earmark-bar-graph",
    roles: ["systemAdmin", "admin"],
  },
      {
    label: "Alerts",
    path: "/alerts",
    icon: "exclamation-circle",
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
    label: "Fulfillment",
    path: "/alerts/fulfillment-issues",
    icon: "check-circle",
    roles: ["systemAdmin", "admin"],
  },
       {
    label: "Low Stock",
    path: "/alerts/lowstock-alert",
    icon: "exclamation-diamond",
    roles: ["systemAdmin", "admin"],
  },
    ],
  },


];

export default sidebarMenuList;