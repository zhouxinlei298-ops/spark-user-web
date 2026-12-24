import type { SpTabBarVariant } from '@sparkzxl/ui-components';

export interface AppState {
  theme: string;
  /** 主题来源：仅 light/dark 两种手动选择，不跟随系统自动切换 */
  themeMode: 'light' | 'dark';
  colorWeek: boolean;
  navbar: boolean;
  tabBar: boolean;
  menu: boolean;
  menuCollapse: boolean;
  footer: boolean;
  menuWidth: number;
  /** 侧边栏折叠后的宽度（px） */
  menuCollapsedWidth: number;
  /** 侧边菜单项高度（px） */
  menuItemHeight: number;
  /** 顶部导航高度覆盖值，支持 px 数字或 CSS 尺寸表达式；缺省时消费 --sp-navbar-height */
  navbarHeight?: number | string;
  /** 页脚高度，支持 px 数字或 CSS 尺寸表达式 */
  footerHeight: number | string;
  /** 页签条高度（px） */
  tabBarHeight: number;
  /** 单个页签高度（px） */
  tabItemHeight: number;
  /** 页签视觉形态：梯形是既有独立设计，胶囊是同层级轻量形态 */
  tabBarVariant: SpTabBarVariant;
  /** 侧边栏底部折叠触发器高度（px） */
  siderTriggerHeight: number;
  /** 内容区/页签条左右留白（px） */
  contentPadding: number;
  /** 布局最小宽度（px），低于它整体横向滚动 */
  layoutMinWidth: number;
  /** 页面卡片最小高度补偿（px）：卡片最小高度 = 容器高度 − 该值 */
  pageCardOffset: number;
  globalSettings: boolean;
  [key: string]: unknown;
}
