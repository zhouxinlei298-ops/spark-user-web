<template>
  <SpAConfigProvider :locale="locale" :theme="antdThemeConfig">
    <theme-token-bridge :tokens="activeTokenOverrides" />
    <router-view></router-view>
    <global-setting />
  </SpAConfigProvider>
</template>

<script lang="ts" setup>
  import enUS from 'antdv-next/dist/locale/en_US';
  import zhCN from 'antdv-next/dist/locale/zh_CN';
  import { theme as antdTheme } from 'antdv-next';
  import { useRouter } from 'vue-router';
  import { antdvThemeFromContract, defaultTokenContract, mergeTokenContract, resolveTokenValues } from '@sparkzxl/design-tokens';
  import type { ThemeName, TokenOverride } from '@sparkzxl/design-tokens';
  import type { Locale } from 'antdv-next/dist/locale';
  import GlobalSetting from '@/components/global-setting/index.vue';
  import ThemeTokenBridge from '@/components/theme-token-bridge/index.vue';
  import useLocale from '@/hooks/locale';
  import { useInitialTheme } from '@/hooks/initial-theme';
  import { useAppStore } from '@/store';
  import { installInteractionSoftNavigator } from '@/router/interaction-soft-nav';
  import { syncDayjsLocale } from '@/utils/dayjs-locale';
  // 业务覆盖：只写要改的 --sp-* 变量（light / dark 可分别覆盖）。默认空 = 完全用组件库默认契约。
  import themeOverride from '@/config/theme-override.json';

  defineComponent({
    ThemeTokenBridge,
    GlobalSetting,
  });
  const { currentLocale } = useLocale();
  const appStore = useAppStore();
  useInitialTheme();
  installInteractionSoftNavigator(useRouter());

  watch(
    currentLocale,
    (locale) => {
      syncDayjsLocale(locale);
      // <html lang> 与界面语言保持一致，读屏与翻译工具按当前语言解析。
      document.documentElement.lang = locale.toLowerCase();
    },
    { immediate: true },
  );

  // 框架无关契约：组件库给默认值（颜色来自 palette.less + semantic-tokens.less，
  // 尺寸来自 size-tokens.json），业务只在 theme-override.json 里覆盖差异。
  // AntDV 只是其中一个适配器；业务 CSS 一律消费 --sp-*，不感知框架。
  const tokenContract = computed(() => mergeTokenContract(defaultTokenContract, themeOverride as TokenOverride));
  const tokenTheme = computed<ThemeName>(() => (appStore.theme === 'dark' ? 'dark' : 'light'));
  const activeTokenValues = computed(() => resolveTokenValues(tokenContract.value, tokenTheme.value));
  // 静态契约（semantic-tokens.less + tokens.css，颜色由 src/assets/style/sp-palette.less 覆盖）是基准值；
  // 只有 theme-override.json 里显式声明的差异才在运行时写内联变量。
  const activeTokenOverrides = computed<Record<string, string>>(() => (themeOverride as TokenOverride)[tokenTheme.value] ?? {});

  const antdThemeConfig = computed(() => {
    const isDark = appStore.theme === 'dark';
    // 适配器负责「契约 → AntDV token」；algorithm 由应用主题决定。
    // 注意：AntDV 4.x 没有 v5 的 theme.cssVar；它的 CSS 变量接口是 Arco 风格的主色变量，
    // 与本项目通道式的 --sp-primary-rgb-1..7（供 rgb() 使用）语义不同，不要混用。
    return {
      ...antdvThemeFromContract(activeTokenValues.value, {
        extraToken: { wireframe: true },
      }),
      algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    };
  });

  const locale = computed<Locale>(() => {
    switch (currentLocale.value) {
      case 'zh-CN':
        return zhCN;
      case 'en-US':
        return enUS;
      default:
        return enUS;
    }
  });
</script>
