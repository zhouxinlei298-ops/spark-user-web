import { computed } from 'vue';
import { useAppStore } from '@/store';

/** 顶部与认证页共用的显式主题切换：手动切换后退出“跟随系统”。 */
export function useThemeToggle() {
  const appStore = useAppStore();
  const theme = computed<'light' | 'dark'>(() => (appStore.theme === 'dark' ? 'dark' : 'light'));

  const toggleTheme = () => {
    const nextTheme = theme.value === 'dark' ? 'light' : 'dark';
    appStore.updateSettings({ themeMode: nextTheme });
    appStore.toggleTheme(nextTheme === 'dark');
  };

  return { theme, toggleTheme };
}
