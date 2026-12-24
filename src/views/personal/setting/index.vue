<template>
  <div class="user-setting-page">
    <UserPanel :data="userStore" />

    <div class="page-body">
      <div class="page-main">
        <SpATabs v-model:active-key="activeTab" tab-placement="start" type="line" :items="settingTabs" destroy-on-hidden>
          <template #contentRender="{ item }">
            <BasicInformation v-if="item.key === 'basic'" :data="userStore" />
            <SecuritySettings v-else-if="item.key === 'security'" :data="userStore" />
            <ActivityCenter v-else-if="item.key === 'activity'" />
            <div v-else-if="item.key === 'authorization'" class="authorization-pane">
              <SectionHeading
                :title="translate('userSetting.security.section.authorization')"
                :description="translate('userSetting.security.section.authorizationSubtitle')"
              />
              <AuthorizedApps />
              <UserConsents />
            </div>
          </template>
        </SpATabs>
      </div>

      <aside class="page-rail">
        <SecurityOverview />
      </aside>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { useUserStore } from '@/store';
  import { translate } from '@/locale';
  import UserPanel from './components/user-panel.vue';
  import BasicInformation from './components/basic-information.vue';
  import SecuritySettings from './components/security-settings.vue';
  import ActivityCenter from './components/activity-center.vue';
  import AuthorizedApps from './components/authorized-apps.vue';
  import UserConsents from './components/user-consents.vue';
  import SectionHeading from './components/section-heading.vue';
  import SecurityOverview from './components/security-overview.vue';
  import { createSecurityOverviewContext, provideSecurityOverview } from './composables/security-overview';

  /**
   * 用户设置信息架构：基础信息 / 安全设置 / 登录与活动 / 授权管理。
   *
   * <p>一级 Tab 与「安全设置」「登录与活动」内部的子导航均为卡片内上下排列的 Tab，
   * 切换状态只保存在组件内部，不写入路由参数；面板惰性加载并在离开时销毁，
   * 避免隐藏 Tab 在后台发起请求。</p>
   */
  const userStore = useUserStore();

  const activeTab = ref('basic');
  const settingTabs = computed(() => [
    { key: 'basic', label: translate('userSetting.tab.basicInformation') },
    { key: 'security', label: translate('userSetting.tab.securitySettings') },
    { key: 'activity', label: translate('userSetting.tab.activity') },
    { key: 'authorization', label: translate('userSetting.tab.authorization') },
  ]);

  // 安全概览状态由页面统一持有：右侧摘要卡与安全设置区块共用同一份数据。
  const securityOverview = createSecurityOverviewContext();
  provideSecurityOverview(securityOverview);

  onMounted(() => {
    securityOverview.reload();
  });
</script>

<style scoped lang="less">
  .user-setting-page {
    width: 100%;
    min-width: 0;
    margin: 0 auto;
  }

  .page-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 20px;
    align-items: start;
    margin-top: 16px;
  }

  .page-main {
    min-height: 480px;
    min-width: 0;
    padding: 20px;
    background-color: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
  }

  .page-rail {
    position: sticky;
    top: 16px;
  }

  .authorization-pane {
    // 子组件（本仓 AuthorizedApps）根元素带的是子组件自己的 scoped 属性，父级命中需要 :deep；
    // 这是业务组件边界，不是穿透 UI 库内部结构。
    :deep(.authorized-apps) {
      margin-top: 4px;
    }
  }

  @media (max-width: 1080px) {
    .page-body {
      grid-template-columns: minmax(0, 1fr);
    }

    .page-rail {
      position: static;
    }
  }
</style>
