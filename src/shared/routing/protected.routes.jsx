import { Navigate } from 'react-router';
import { DashboardLayout } from '../layouts';
import Users from '../../User/Users.view'
import DbBackups from '../../DbBackups/DbBackups.view';
import KnowledgeBase from '../../AI/KnowledgeBase.view';
import ChatLogs from '../../AI/ChatLogs.view';
import DashboardMain from '../../DashboardMain.view';
import ServerStats from '../../Server/ServerStats.view';
import ServerErrors from '../../Server/ServerErrors.view';
import ServerLogs from '../../Server/ServerLogs.view';
import Items from '../../Item/Items.view';
import ItemIntake from '../../ItemIntake/itemIntake.view';
import ItemUnitConversions from '../../ItemUnitConversion/ItemUnitConversions.view';
import Uom from '../../UOM/Uom.view';
import TransactionTypes from '../../Labels/TransactionTypes/TransactionTypes.view';
import VarianceCodes from '../../Labels/VarianceCode/VarianceCodes.view';
import AdjustmentCodes from '../../Labels/AdjustmentCodes/AdjustmentCodes.view';
import Allocations from '../../Allocations/Allocations.view';
import InventoryTransactions from '../../InventoryTransactions/InventoryTransactions.view';
import InventoryAdjustments from '../../InventoryAdjustments/InventoryAdjustments.view';
import Warehouses from '../../warehouse/Warehouses.view';
import Suppliers from '../../suppliers/Suppliers.view';
import SupplierItems from '../../suppliers/SupplierItems.view';
import PurchaseOrders from '../../purchases/PurchaseOrders.view';
import PurchaseOrderItems from '../../purchases/PurchaseOrderItems.view';
import Boms from '../../Bom/Boms.view';
import BomRevisions from '../../Bom/BomRevisions.view';
import WorkOrders from '../../WorkOrder/WorkOrder.view';
import WorkOrderReservations from '../../WorkOrderReservations/WorkOrderReservation.view';
import LowStockAlerts from '../../Alerts/LowStockAlert/LowStockAlert.view';
import FulfillmentIssues from '../../Alerts/FulfillmentIssue/FulfillmentIssue.view';


const protectedRoutes = [
  {
    path: '/dashboard',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: DashboardMain,
  },
  {
    path: '/users',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Users,
  },
    {
    path: '/inventory/items',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Items,
  },
    {
    path: '/inventory/item-intake',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ItemIntake,
  },
  {
    path: '/system/unit-conversions',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ItemUnitConversions,
  },
  {
    path: '/system/uom',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Uom,
  },
  {
    path: '/system/labels/transaction-types',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: TransactionTypes,
  },
  {
    path: '/system/labels/codes',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: VarianceCodes,
  },
  {
    path: '/system/labels/adjustment-codes',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: AdjustmentCodes,
  },
      {
    path: '/inventory/allocations',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Allocations,
  },
  {
    path: '/inventory/transactions',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: InventoryTransactions,
  },
  {
    path: '/inventory/adjustments',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: InventoryAdjustments,
  },
  {
    path: '/inventory/warehouses',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Warehouses,
  },
  {
    path: '/suppliers',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Suppliers,
  },
  {
    path: '/suppliers/items',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: SupplierItems,
  },
  {
    path: '/purchases/orders',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: PurchaseOrders,
  },
  {
    path: '/purchases/items',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: PurchaseOrderItems,
  },
   {
    path: '/production/boms',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: Boms,
  },
  {
    path: '/production/boms/:bomId/revisions',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: BomRevisions,
  },
     {
    path: '/production/workorders',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: WorkOrders,
  },

       {
    path: '/production/workorder-reservations',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: WorkOrderReservations,
  },
       {
    path: '/alerts/fulfillment-issues',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: FulfillmentIssues,
  },
         {
    path: '/alerts/lowstock-alert',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: LowStockAlerts,
  },
  

  

  {
    path: '/ai',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: KnowledgeBase,
  },
  {
    path: '/ai/chat-logs',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ChatLogs,
  },
  {
    path: '/ai/knowledge-base',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: KnowledgeBase,
  },
  // {
  //   path: '/logs',
  //   exact: true,
  //   layout: DashboardLayout,
  //   roles: ['systemAdmin', 'admin'],
  //   element: Logs,
  // },
  {
    path: '/server',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ServerStats,
  },
  {
    path: '/server/server-errors',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ServerErrors,
  },
  {
    path: '/server/server-logs',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: ServerLogs,
  },
  {
    path: '/db-backups',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: () => <Navigate to={'/db-backups/pro'} />,
  },
  {
    path: '/db-backups/:db',
    exact: true,
    layout: DashboardLayout,
    roles: ['systemAdmin', 'admin'],
    element: DbBackups,
  },
];

export default protectedRoutes;