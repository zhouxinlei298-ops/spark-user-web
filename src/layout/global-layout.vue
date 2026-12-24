<template>
  <SpLayout
    class="global-layout"
    :collapsed="collapse"
    :show-sider="renderMenu"
    :show-navbar="navbar"
    :show-tab-bar="appStore.tabBar"
    :show-footer="footer"
    :sider-width="appStore.menuWidth"
    :collapsed-width="appStore.menuCollapsedWidth"
    :navbar-height="appStore.navbarHeight"
    :footer-height="appStore.footerHeight"
    :sider-trigger-height="appStore.siderTriggerHeight"
    :content-padding="appStore.contentPadding"
    :min-width="appStore.layoutMinWidth"
    :page-card-offset="appStore.pageCardOffset"
    :mobile-menu-open="mobileMenuOpen"
    :full-width="route.meta.fullWidth === true"
    :dark="appStore.theme === 'dark'"
    @update:collapsed="setCollapsed"
  >
    <template #sider="{ collapsed }">
      <SideMenu :routes="sideMenuRoutes" :console-route="activeTopRoute" :collapsed="collapsed" />
    </template>
    <template #navbar>
      <NavBar :menu-placement="menuPlacement" />
    </template>
    <template #tab-bar>
      <TabBar />
    </template>
    <template #default>
      <PageLayout />
    </template>
    <template #footer>
      <Footer />
    </template>
  </SpLayout>
</template>

<script lang="ts" setup>
  import { computed, watch } from 'vue';
  import { useRoute } from 'vue-router';
  import { SpLayout } from '@sparkzxl/ui-components';
  import Footer from '@/components/footer/index.vue';
  import NavBar from '@/components/navbar/index.vue';
  import SideMenu from '@/components/side-menu/index.vue';
  import TabBar from '@/components/tab-bar/index.vue';
  import { useAppStore } from '@/store';
  import { useNavigation } from '@/hooks/navigation';
  import PageLayout from '@/layout/page-layout.vue';

  // 内容区只有 page-layout 一种布局：卡片 / 无卡片（route.meta.layout === 'baseLayout'）由它按路由 meta 选择。

  const route = useRoute();

  const appStore = useAppStore();
  const { sideMenuRoutes, activeTopRoute } = useNavigation();
  const menuPlacement = computed(() => route.meta.menuPlacement ?? 'both');
  const navbar = computed(() => appStore.navbar);
  const renderMenu = computed(() => appStore.menu && ['both', 'side'].includes(menuPlacement.value));
  const footer = computed(() => appStore.footer);
  const mobileMenuOpen = computed(() => appStore.mobileMenuOpen === true);
  const collapse = computed(() => appStore.menuCollapse);

  const setCollapsed = (val: boolean) => {
    appStore.updateSettings({ menuCollapse: val });
  };

  watch(
    () => route.fullPath,
    () => {
      if (mobileMenuOpen.value) appStore.updateSettings({ mobileMenuOpen: false });
    },
  );
</script>

<style scoped lang="less">
  // 内容区统一使用系统页面底色（--sp-color-surface-page），不叠加位图纹理或渐变。
  // 选择器高于组件库默认的 .sp-layout__content .sp-layout__container，避免依赖样式加载顺序。
  .global-layout.sp-layout :deep(.sp-layout__content .sp-layout__container) {
    background-color: var(--sp-color-surface-page);
  }
</style>
