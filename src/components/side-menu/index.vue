<template>
  <SpSideMenu
    :routes="menuItems"
    :collapsed="collapsed"
    :menu-item-height="appStore.menuItemHeight"
    :selected-key="selectedKey"
    @select="handleSelect"
  >
    <template #context="{ collapsed: contextCollapsed }">
      <MenuContext :route="consoleRoute" :collapsed="contextCollapsed" />
    </template>
  </SpSideMenu>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import type { RouteRecordRaw } from 'vue-router';
  import { useRoute, useRouter } from 'vue-router';
  import { getLeafRoute, SpSideMenu, type SpMenuItem } from '@sparkzxl/ui-components';
  import MenuContext from '@/components/menu-context/index.vue';
  import { useAppStore } from '@/store';

  defineOptions({ name: 'SideMenu' });

  const props = withDefaults(
    defineProps<{
      /** 当前控制台的侧边菜单路由 */
      routes: RouteRecordRaw[];
      /** 当前激活的顶部控制台路由（用于菜单顶部的上下文） */
      consoleRoute?: RouteRecordRaw;
      /** 侧边栏折叠态 */
      collapsed?: boolean;
    }>(),
    {
      consoleRoute: undefined,
      collapsed: false,
    },
  );

  const appStore = useAppStore();
  const route = useRoute();
  const router = useRouter();
  const menuItems = computed(() => props.routes as unknown as SpMenuItem[]);
  const selectedKey = computed(() => {
    const targetRoute = getLeafRoute(route);
    return targetRoute?.name !== undefined && targetRoute.meta?.hideInMenu !== true ? String(targetRoute.name) : undefined;
  });

  const handleSelect = (item: SpMenuItem) => {
    if (item.name !== undefined) router.push({ name: item.name });
  };
</script>
