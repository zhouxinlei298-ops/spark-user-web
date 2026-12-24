import type { RouteRecordRaw } from 'vue-router';
import Dashboard from './dashboard';
import TenantSettings from './tenant-settings';
import OrgPermission from './org-permission';
import EnterpriseManagement from './enterprise-management';
import AppIdentity from './app-identity';
import SecurityManagement from './security-management';
import AuditCenter from './audit-center';
import PlatformManagement from './platform-management';
import OpsCenter from './ops-center';
/** simple */
import Personal from './personal';
/** simple end */
import legacyRedirects from './legacy-redirects';

const appRoutes: RouteRecordRaw[] = [
  Dashboard,
  TenantSettings,
  EnterpriseManagement,
  AppIdentity,
  OrgPermission,
  SecurityManagement,
  AuditCenter,
  PlatformManagement,
  OpsCenter,
  // 个人中心 / 用户设置：保留路由定义，仅通过右上角头像下拉进入，不显示在侧边栏
  Personal,
  ...legacyRedirects,
];

export default appRoutes;
