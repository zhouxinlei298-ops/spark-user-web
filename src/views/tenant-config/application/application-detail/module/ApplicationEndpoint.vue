<template>
  <div class="application-endpoint">
    <SpACard
      variant="borderless"
      :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
      title="租户认证页面"
    >
      <SpADescriptions :column="{ xs: 1, sm: 1, md: 2 }" layout="horizontal" size="middle">
        <SpADescriptionsItem v-for="field in tenantEndpointFields" :key="field.key" :label="field.label">
          <span class="endpoint-value" :title="displayUrl(endpoint?.[field.key])">{{ displayUrl(endpoint?.[field.key]) }}</span>
        </SpADescriptionsItem>
      </SpADescriptions>
    </SpACard>

    <SpACard
      variant="borderless"
      :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
      title="OAuth/OIDC 协议端点"
    >
      <SpADescriptions :column="{ xs: 1, sm: 1, md: 2 }" layout="horizontal" size="middle">
        <SpADescriptionsItem v-for="field in protocolEndpointFields" :key="field.key" :label="field.label">
          <SpATypographyLink
            v-if="isHttpUrl(endpoint?.[field.key])"
            :href="endpoint?.[field.key]"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ endpoint?.[field.key] }}
          </SpATypographyLink>
          <span v-else class="endpoint-value" :title="displayUrl(endpoint?.[field.key])">{{ displayUrl(endpoint?.[field.key]) }}</span>
        </SpADescriptionsItem>
      </SpADescriptions>
    </SpACard>
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { getEndpointByAppId } from '@/api/application';
  import type { ApplicationEndpointView } from '@/types/application';

  const props = defineProps<{ appId: string }>();

  const endpoint = ref<ApplicationEndpointView | null>(null);
  const endpointLoadFailed = ref(false);

  const tenantEndpointFields = [
    { key: 'loginUrl', label: '租户登录页' },
    { key: 'registerUrl', label: '独立注册页' },
    { key: 'forgotPasswordUrl', label: '忘记密码页' },
    { key: 'consentUrl', label: 'Consent 授权确认页' },
    { key: 'mfaUrl', label: 'MFA 验证页' },
    { key: 'mfaEnrollmentUrl', label: 'TOTP 绑定页' },
  ] as const;
  const protocolEndpointFields = [
    { key: 'issuer', label: 'Issuer' },
    { key: 'authorizationUrl', label: 'Authorization' },
    { key: 'tokenUrl', label: 'Token' },
    { key: 'userinfoUrl', label: 'UserInfo' },
    { key: 'discoveryUrl', label: 'Discovery' },
    { key: 'jwksUrl', label: 'JWKS' },
    { key: 'logoutUrl', label: 'Logout' },
    { key: 'revokeTokenUrl', label: 'Revoke Token' },
  ] as const;

  const displayUrl = (value?: string) => (endpointLoadFailed.value ? '加载失败' : value || '—');

  const isHttpUrl = (value?: string): value is string => {
    if (!value) return false;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  let endpointRequestId = 0;
  watch(
    () => props.appId,
    async (appId) => {
      endpointRequestId += 1;
      const requestId = endpointRequestId;
      endpoint.value = null;
      endpointLoadFailed.value = false;
      if (!appId) return;
      try {
        const result = await getEndpointByAppId({ appId });
        if (requestId === endpointRequestId) {
          endpoint.value = result;
        }
      } catch {
        if (requestId === endpointRequestId) {
          endpoint.value = null;
          endpointLoadFailed.value = true;
        }
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .application-endpoint {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .endpoint-value {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }

  :deep(.ant-descriptions-item-content) {
    min-width: 0;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
</style>
