<template>
  <div class="application-overview">
    <SpACard variant="borderless" :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }" title="基本信息">
      <SpADescriptions :column="{ xs: 1, sm: 1, md: 2 }" size="middle">
        <SpADescriptionsItem label="应用名称">{{ application.appName || '—' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="应用类型">{{ application.appTypeName || application.appType || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="应用状态">
          <SpATag :color="application.status ? 'success' : 'default'">{{ application.status ? '启用' : '禁用' }}</SpATag>
        </SpADescriptionsItem>
        <SpADescriptionsItem label="应用地址">{{ application.appUrl || '—' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="App ID">
          <div v-if="appId" class="application-overview__code">
            <span class="application-overview__code-value" :title="appId">{{ appId }}</span>
            <SpCopyText :text="appId" icon-only />
          </div>
          <span v-else>—</span>
        </SpADescriptionsItem>
        <SpADescriptionsItem label="App Secret">
          <div v-if="application.appSecret" class="application-overview__copy">
            <SpAInput :value="maskedSecret" readonly />
            <SpCopyText :text="maskedSecret" icon-only />
          </div>
          <span v-else>—</span>
        </SpADescriptionsItem>
        <SpADescriptionsItem label="应用简介" :span="2">{{ application.describe || '—' }}</SpADescriptionsItem>
      </SpADescriptions>
    </SpACard>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  const props = defineProps<{
    application: Record<string, any>;
    appId: string;
  }>();

  const maskedSecret = computed(() => {
    const secret = String(props.application.appSecret || '');
    return secret ? `••••••${secret.slice(-4)}` : '';
  });
</script>

<style scoped lang="less">
  .application-overview {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .application-overview__code {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
  }

  .application-overview__code-value {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
    background: var(--sp-color-fill-quaternary);
    border-radius: 4px;
    padding: 2px 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }

  :deep(.ant-descriptions-item-content) {
    min-width: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
</style>
