<template>
  <div class="application-client-config">
    <SpACard title="授权配置" variant="borderless" class="application-client-config__card" :styles="clientConfigCardStyles">
      <template #extra>
        <SpASpace align="center">
          <SpATypographyText>协议</SpATypographyText>
          <SpATag color="blue">OIDC</SpATag>
          <SpAButton type="primary" :loading="saving" @click="save">保存客户端配置</SpAButton>
        </SpASpace>
      </template>
      <application-oi-dc-client-config :open="modalVisible" protocol="oidc" :data="formModel" />
    </SpACard>
  </div>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import type { CSSProperties } from 'vue';
  import { getClientByAppId, updateClientById } from '@/api/application';
  import ApplicationOiDcClientConfig from './ApplicationOiDcClientConfig.vue';
  import { normalizeClientProtocolForm } from './client-protocol';

  // 官方 styles 语义槽位：收紧卡片头/体内边距，避免 :deep 穿透 Card 内部结构。
  const clientConfigCardStyles: Record<string, CSSProperties> = {
    header: { minHeight: '56px', padding: '0 20px', borderBottom: 'none' },
    body: { padding: '12px 20px 20px' },
  };

  const generateFormModel = () => {
    return {
      id: null,
      appId: null,
      protocol: 'oidc',
      protocolName: 'OIDC',
      redirectUri: null,
      logoutRedirectUri: null,
      available: true,
      description: null,
      scopes: null,
      scopeCodeList: [],
      grantTypes: null,
      grantTypeList: [],
      responseTypeCode: null,
      responseTypes: null,
      responseTypeList: [],
      autoApprove: false,
      enablePkce: false,
      codeChallengeMethod: null,
      isRestrictLogin: false,
    };
  };

  defineComponent({ ApplicationOiDcClientConfig });
  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
  });
  const modalVisible = ref(false);
  const saving = ref(false);
  const formModel = ref<any>(generateFormModel());
  const loadData = async (appId: string) => {
    formModel.value = normalizeClientProtocolForm(await getClientByAppId({ appId }));
    formModel.value.scopeCodeList = formModel.value.scopeCodeList || formModel.value.scopeList || formModel.value.scopes?.split(' ') || [];
    formModel.value.autoApprove = Boolean(formModel.value.autoApprove);
  };

  // 保存失败时的服务端拒绝原因：http-client 已按信封 toast 一条具体消息，
  // 这里只在拿不到服务端消息时兜底，避免泛化文案顶替具体原因（002 演练 F-3）。
  const lastServerErrorMessage = ref('');
  const validateAndSubmit = async (): Promise<boolean> => {
    const submitData = formModel.value;
    normalizeClientProtocolForm(submitData);
    if (submitData.id !== null) {
      try {
        lastServerErrorMessage.value = '';
        return Boolean(await updateClientById(submitData));
      } catch (error) {
        const message = (error as { message?: unknown } | undefined)?.message;
        lastServerErrorMessage.value = typeof message === 'string' && message ? message : '';
        return false;
      }
    }
    return false;
  };
  const save = async () => {
    saving.value = true;
    try {
      if (await validateAndSubmit()) {
        Message.success('客户端配置已保存');
      } else if (!lastServerErrorMessage.value) {
        Message.error('请检查客户端配置后重试');
      }
    } finally {
      saving.value = false;
    }
  };
  defineExpose({
    validateAndSubmit,
  });
  watchEffect(() => {
    if (props.open) {
      loadData(props.data);
    }
    modalVisible.value = props.open;
  });
</script>

<style scoped lang="less">
  .application-client-config {
    width: 100%;
  }

  .application-client-config__card {
  }
</style>
