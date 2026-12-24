<template>
  <section class="application-detail">
    <header class="application-header">
      <div class="application-header__body">
        <div class="app-icon">
          <SpIcon name="icon-common" />
        </div>
        <div class="application-identity">
          <div class="application-identity__title">
            <SpATypographyTitle :level="4" class="application-detail__title">
              {{ application.appName || '应用详情' }}
            </SpATypographyTitle>
          </div>
          <div v-if="appId" class="application-identity__meta">
            <span class="application-identity__label">App ID:</span>
            <span class="application-identity__appid" :title="appId">{{ appId }}</span>
            <SpATag v-if="application.statusName" :color="application.status ? 'success' : 'default'">
              {{ application.statusName }}
            </SpATag>
            <span class="application-identity__type">{{ application.appTypeName || application.appType || '应用' }}</span>
          </div>
        </div>
      </div>
      <!-- 下载密钥（ADR-0018）：服务端附件流，下载的是当前有效密钥；公开客户端没有客户端密钥，不展示入口。 -->
      <div v-if="canDownloadSecret" class="application-header__actions">
        <SpAButton :loading="downloadingSecret" @click="downloadSecret">下载密钥</SpAButton>
      </div>
    </header>

    <div class="detail-content">
      <SpATabs :active-key="activeTab" :items="applicationTabs" :styles="detailTabsStyles" @update:active-key="selectTab">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'overview'">
            <ApplicationConfig
              :key="overviewFormKey"
              :open="activeTab === 'overview'"
              :data="appId"
              :show-endpoints="false"
              @saved="handleSaved"
            />
          </template>
          <template v-if="item.key === 'endpoint'">
            <ApplicationEndpoint :app-id="appId" />
          </template>
          <template v-if="item.key === 'client'">
            <ApplicationClientConfig :open="activeTab === 'client'" :data="appId" />
            <ApplicationClientPolicy :open="activeTab === 'client'" :data="appId" />
            <ApplicationScopePolicy :open="activeTab === 'client'" :data="appId" />
          </template>
          <template v-if="item.key === 'scope'">
            <ApplicationScopeUserConfig :open="activeTab === 'scope'" :data="appId" />
          </template>
          <template v-if="item.key === 'secret'">
            <ApplicationClientSecret v-if="application.appType === 'server'" :open="activeTab === 'secret'" :data="appId" />
            <SpAEmpty v-else description="公开客户端不使用客户端密钥。" />
          </template>
          <template v-if="item.key === 'security'">
            <ApplicationVerificationPolicy :open="activeTab === 'security'" :data="appId" />
            <ApplicationSecurityPolicy :open="activeTab === 'security'" :data="appId" />
            <ApplicationAuthAttemptAudit :open="activeTab === 'security'" :data="appId" />
          </template>
          <template v-if="item.key === 'token'">
            <ApplicationTokenPolicy :open="activeTab === 'token'" :data="appId" />
          </template>
          <template v-if="item.key === 'protocol'">
            <ApplicationProtocolProfile :open="activeTab === 'protocol'" :data="appId" />
          </template>
          <template v-if="item.key === 'resource'">
            <ApplicationResource :open="activeTab === 'resource'" :data="appId" />
          </template>
        </template>
      </SpATabs>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import type { CSSProperties } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useRoute, useRouter } from 'vue-router';
  import { MANAGEMENT_CLIENT_APP_ID, downloadSecretFile, getByAppId } from '@/api/application';
  import { useUserStore } from '@/store';
  import ApplicationConfig from '../application-list/module/ApplicationConfig.vue';
  import ApplicationEndpoint from './module/ApplicationEndpoint.vue';
  import ApplicationClientConfig from '../application-list/module/ApplicationClientConfig.vue';
  import ApplicationClientPolicy from './module/ApplicationClientPolicy.vue';
  import ApplicationResource from '../application-list/module/ApplicationResource.vue';
  import ApplicationScopePolicy from './module/ApplicationScopePolicy.vue';
  import ApplicationScopeUserConfig from '../application-list/module/ApplicationScopeUserConfig.vue';
  import ApplicationClientSecret from './module/ApplicationClientSecret.vue';
  import ApplicationSecurityPolicy from './module/ApplicationSecurityPolicy.vue';
  import ApplicationVerificationPolicy from './module/ApplicationVerificationPolicy.vue';
  import ApplicationAuthAttemptAudit from './module/ApplicationAuthAttemptAudit.vue';
  import ApplicationTokenPolicy from './module/ApplicationTokenPolicy.vue';
  import ApplicationProtocolProfile from './module/ApplicationProtocolProfile.vue';

  // 官方 styles 语义槽位：窄屏下页签头横向滚动，避免 :deep 穿透组件内部。
  const detailTabsStyles: Record<string, CSSProperties> = { header: { overflowX: 'auto' } };

  const validTabs = new Set(['overview', 'endpoint', 'client', 'scope', 'secret', 'security', 'token', 'protocol', 'resource']);
  const applicationTabs = [
    { key: 'overview', label: '概览' },
    { key: 'endpoint', label: '端点信息' },
    { key: 'client', label: 'OAuth 客户端' },
    { key: 'scope', label: '授权用户' },
    { key: 'secret', label: '密钥管理' },
    { key: 'security', label: '安全策略' },
    { key: 'token', label: '令牌与授权' },
    { key: 'protocol', label: '协议与资源受众' },
    { key: 'resource', label: '资源与访问' },
  ];
  const route = useRoute();
  const router = useRouter();
  const userStore = useUserStore();
  const appId = computed(() => String(route.params.appId || ''));
  const activeTab = ref('overview');
  const overviewFormKey = ref(0);
  const application = ref<Record<string, any>>({});
  const downloadingSecret = ref(false);
  // 只有服务端应用拥有客户端密钥（与「密钥管理」页签的判定同源）；是否真能下载由服务端校验。
  // 内置客户端 master 的密钥由部署配置管理、不随库轮换，服务端拒绝为其签发下载，入口同步隐藏。
  const canDownloadSecret = computed(
    () =>
      Boolean(appId.value) &&
      appId.value !== MANAGEMENT_CLIENT_APP_ID &&
      String(application.value.appType || '').toLowerCase() === 'server',
  );
  const detailTenantKey = (id: string) => `appDetailTenant:${id}`;
  const loadApplication = async () => {
    if (!appId.value) {
      return;
    }
    // 服务端 getByAppId 不按租户过滤，切换租户后仍会返回旧租户的应用。
    // 比对进入详情页时记录的租户与当前租户，不一致说明发生了租户切换，回到应用列表。
    const currentTenant = userStore.tenantId;
    const recordedTenant = sessionStorage.getItem(detailTenantKey(appId.value));
    if (recordedTenant && currentTenant && recordedTenant !== currentTenant) {
      sessionStorage.removeItem(detailTenantKey(appId.value));
      Message.warning('租户已切换，已返回应用列表');
      await router.replace({ name: 'ApplicationManagement' });
      return;
    }
    try {
      const data = await getByAppId({ appId: appId.value });
      if (!data || !data.appId) {
        Message.warning('应用不存在，已返回应用列表');
        await router.replace({ name: 'ApplicationManagement' });
        return;
      }
      application.value = data;
      if (currentTenant) {
        sessionStorage.setItem(detailTenantKey(appId.value), currentTenant);
      }
    } catch {
      await router.replace({ name: 'ApplicationManagement' });
    }
  };

  const syncActiveTab = () => {
    const tab = String(route.query.tab || 'overview');
    activeTab.value = validTabs.has(tab) ? tab : 'overview';
  };

  const selectTab = (tab: string | number) => {
    const nextTab = String(tab);
    activeTab.value = validTabs.has(nextTab) ? nextTab : 'overview';
    router.replace({ query: { ...route.query, tab: nextTab } });
  };

  const handleSaved = async () => {
    overviewFormKey.value += 1;
    await loadApplication();
  };

  // 下载当前有效客户端密钥：文件名与两行内容（appId / clientSecret）由服务端生成，与 AUW 一致。
  // 服务端以 JSON 错误信封拒绝时请求层会弹出错误提示，这里只兜底网络异常，避免再叠加一条成功提示。
  const downloadSecret = async () => {
    if (!appId.value || downloadingSecret.value) return;
    downloadingSecret.value = true;
    try {
      await downloadSecretFile(appId.value);
    } catch {
      Message.error('密钥文件下载失败，请重试');
    } finally {
      downloadingSecret.value = false;
    }
  };

  watch(() => route.query.tab, syncActiveTab, { immediate: true });
  watch(appId, loadApplication, { immediate: true });
</script>

<style scoped lang="less">
  .application-detail {
    min-width: 0;
  }
  .application-header {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    padding-top: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--sp-color-divider);
  }

  .application-header__body {
    display: flex;
    flex: 1;
    gap: 16px;
    align-items: stretch;
    min-width: 0;
  }

  .application-header__actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
  }

  .application-identity {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    justify-content: center;
    height: 48px;
  }

  .application-identity__title {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
    flex-wrap: wrap;
    line-height: 24px;
  }

  .application-identity__meta {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 20px;
  }

  .application-identity__label {
    flex: none;
    color: var(--sp-color-text-tertiary);
  }

  .application-identity__appid {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  .application-identity__type {
    overflow: hidden;
    color: var(--sp-color-text-secondary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .application-detail__title {
    margin: 0;
  }

  .app-icon {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    font-weight: 700;
    color: var(--sp-color-on-primary);
    background: var(--sp-primary-gradient);
    font-size: 24px;
    box-shadow: none;
    transition: all 0.25s ease;
  }
  .detail-content {
    min-width: 0;
  }

  .detail-content :deep(.ant-tabs-nav) {
    margin-bottom: 16px;
  }

  @media (max-width: 768px) {
    .application-header {
      flex-direction: column;
      align-items: stretch;
    }

    .application-header__body {
      flex-direction: column;
    }

    .application-header__actions {
      justify-content: flex-end;
    }
  }
</style>
