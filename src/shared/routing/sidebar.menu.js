import {
  // faGlobe,
  // faUser,
  faBarcode,
  faScrewdriver,
  faTableList,
  faRuler,
  faCircleExclamation,
  faCircleCheck,
  faTriangleExclamation,
  faBomb,
  faRulerCombined,
  faIndustry,
  faPersonDigging,
  faRectangleList,
  faGears,
  faChartPie,
  faTags,
  faArrowRightArrowLeft,
  faSliders,
  faScaleBalanced,
  faWarehouse,
  faTruck,
  faBoxOpen,
  faBuilding,
} from "@fortawesome/free-solid-svg-icons";

const sidebarMenuList = [
  // {
  //   label: "Main",
  //   path: "/dashboard",
  //   icon: faGlobe,
  //   roles: ["systemAdmin", "admin"],
  // },
  // {
  //   label: "Users",
  //   path: "/users",
  //   icon: faUser,
  //   roles: ["systemAdmin", "admin"],
  // },
  {
    label: "Inventory",
    path: "/inventory",
    icon: faBarcode,
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Items",
        path: "/inventory/items",
        icon: faScrewdriver,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Item Intake",
        path: "/inventory/item-intake",
        icon: faTableList,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Allocations",
        path: "/inventory/allocations",
        icon: faChartPie,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Transactions",
        path: "/inventory/transactions",
        icon: faArrowRightArrowLeft,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Adjustments",
        path: "/inventory/adjustments",
        icon: faScaleBalanced,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Warehouses",
        path: "/inventory/warehouses",
        icon: faWarehouse,
        roles: ["systemAdmin", "admin"],
      },
    ],
  },
  {
    label: "Suppliers",
    path: "/suppliers",
    icon: faTruck,
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Suppliers",
        path: "/suppliers",
        icon: faBuilding,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Supplier Items",
        path: "/suppliers/items",
        icon: faBoxOpen,
        roles: ["systemAdmin", "admin"],
      },
    ],
  },
  {
    label: "Production",
    path: "/production",
    icon: faIndustry,
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Boms",
        path: "/production/boms",
        icon: faBomb,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "WorkOrders",
        path: "/production/workorders",
        icon: faPersonDigging,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Reservations",
        path: "/production/workorder-reservations",
        icon: faRectangleList,
        roles: ["systemAdmin", "admin"],
      },
    ],
  },
  {
    label: "System",
    path: "/system",
    icon: faGears,
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Conversions",
        path: "/system/unit-conversions",
        icon: faRuler,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "UOM",
        path: "/system/uom",
        icon: faRulerCombined,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "System Labels",
        path: "/system/labels",
        icon: faTags,
        roles: ["systemAdmin", "admin"],
        subItems: [
          {
            label: "Transaction Types",
            path: "/system/labels/transaction-types",
            icon: faArrowRightArrowLeft,
            roles: ["systemAdmin", "admin"],
          },
          {
            label: "Variance Codes",
            path: "/system/labels/codes",
            icon: faRuler,
            roles: ["systemAdmin", "admin"],
          },
          {
            label: "Adjustment Codes",
            path: "/system/labels/adjustment-codes",
            icon: faSliders,
            roles: ["systemAdmin", "admin"],
          },
        ],
      },
    ],
  },
  {
    label: "Alerts",
    path: "/alerts",
    icon: faCircleExclamation,
    roles: ["systemAdmin", "admin"],
    subItems: [
      {
        label: "Fulfillment",
        path: "/alerts/fulfillment-issues",
        icon: faCircleCheck,
        roles: ["systemAdmin", "admin"],
      },
      {
        label: "Low Stock",
        path: "/alerts/lowstock-alert",
        icon: faTriangleExclamation,
        roles: ["systemAdmin", "admin"],
      },
    ],
  },
];

export default sidebarMenuList;
