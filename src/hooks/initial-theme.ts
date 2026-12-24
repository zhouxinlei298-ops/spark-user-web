import { useAppStore } from '@/store';

/**
 * 主题初始化：启动时按应用配置里的显式选择（settings.json 的 themeMode）应用一次。
 *
 * <p>不做任何监听：既不跟随 prefers-color-scheme，也不 watch themeMode。
 * 主题只在用户手动切换时改变——导航栏切换按钮与设置面板都在改值时直接调用
 * {@code appStore.toggleTheme(...)}。</p>
 */
export function useInitialTheme(): void {
  const appStore = useAppStore();
  appStore.toggleTheme(appStore.themeMode === 'dark');
}
