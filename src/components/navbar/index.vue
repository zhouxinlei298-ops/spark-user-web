<template>
  <SpNavBar @toggle-sider="toggleMobileMenu" @go-home="goHome">
    <template #brand>
      <SpSvgIcon class="brand-mark" name="logo" :width="30" :height="31" />
      <span class="brand-name">{{ appName }} IAM 管理中心</span>
    </template>
    <template #context>
      <TenantContextSwitcher />
    </template>
    <template #center>
      <TopMenu
        v-if="showTopMenu"
        :items="topMenuRoutes"
        :active-name="activeTopRoute?.name ? String(activeTopRoute.name) : undefined"
        @select="navigateToTopRoute"
      />
    </template>
    <template #actions>
      <li class="theme-action">
        <SpThemeToggle :theme="theme" @toggle="toggleTheme" />
      </li>
      <li class="message-action">
        <SpATooltip :title="translate('settings.navbar.alerts')">
          <!-- F4 修复（2026-12-08 三轮迭代）：铃铛作为 Popover 触发器（官方形态），
               toggle/外部关闭由 antdv 内建；trigger=click 对合成事件与受控 v-model 的竞态
               （防抖重派发双翻转 / pointerdown 外部关闭）在触发器外挂结构下无法根治。 -->
          <SpAPopover
            v-model:open="notifyPopoverVisible"
            trigger="click"
            :arrow="false"
            :classes="{ root: 'message-popover' }"
            :styles="{ root: { padding: 0, minWidth: '400px' } }"
          >
            <div class="message-box-trigger">
              <SpABadge :count="9" dot>
                <SpAButton class="nav-btn" type="text" :shape="'circle'">
                  <SpIcon name="icon-notification" />
                </SpAButton>
              </SpABadge>
            </div>
            <template #content>
              <message-box />
            </template>
          </SpAPopover>
        </SpATooltip>
      </li>
      <li>
        <UserDropdown />
      </li>
    </template>
  </SpNavBar>
</template>

<script lang="ts" setup>
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { SpIcon, SpNavBar, SpThemeToggle, SpSvgIcon } from '@sparkzxl/ui-components';
  import { translate } from '@/locale';
  import type { MenuPlacement } from '@/types/router';
  import { useAppStore } from '@/store';
  import { useThemeToggle } from '@/hooks/use-theme-toggle';
  import TopMenu from '@/components/top-menu/index.vue';
  import { useNavigation } from '@/hooks/navigation';
  import { appName } from '@/config/app-name';
  import TenantContextSwitcher from '@/components/tenant-context-switcher/index.vue';
  import { HOME_ROUTE_NAME } from '@/router/constants';
  import MessageBox from '../message-box/index.vue';
  import UserDropdown from '../user-dropdown/index.vue';

  const props = withDefaults(
    defineProps<{
      menuPlacement?: MenuPlacement;
    }>(),
    {
      menuPlacement: 'both',
    },
  );

  const appStore = useAppStore();
  const router = useRouter();
  const { topMenuRoutes, activeTopRoute, navigateToTopRoute } = useNavigation();
  const showTopMenu = computed(() => ['both', 'top'].includes(props.menuPlacement));
  const { theme, toggleTheme } = useThemeToggle();

  const toggleMobileMenu = () => {
    if (!appStore.mobileMenuOpen) {
      appStore.updateSettings({ menuCollapse: false });
    }
    appStore.updateSettings({ mobileMenuOpen: !appStore.mobileMenuOpen });
  };
  const goHome = () => {
    router.push({ name: HOME_ROUTE_NAME });
  };

  // F4 修复（2026-12-08）：Esc 关闭通知面板；toggle 与外部关闭由 antdv trigger=click 内建。
  const notifyPopoverVisible = ref(false);
  const handleNotifyKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && notifyPopoverVisible.value) {
      notifyPopoverVisible.value = false;
    }
  };
  onMounted(() => window.addEventListener('keydown', handleNotifyKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', handleNotifyKeydown));
</script>

<style scoped lang="less">
  @media (max-width: 780px) {
    .theme-action,
    .message-action {
      display: none;
    }
  }
</style>

<style lang="less">
  // F5（2026-12-08）：通知 Popover 面板补回与 Select/DatePicker 一致的浮层阴影。
  .message-popover {
    box-shadow: 0 6px 16px rgb(0 0 0 / 12%);
  }
</style>
