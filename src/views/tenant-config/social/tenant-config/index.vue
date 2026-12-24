<template>
  <SpACard title="租户社交配置" variant="borderless">
    <template #extra>
      <SpAButton type="primary" @click="openConfigDialog()">
        <template #icon><SpIcon name="icon-plus" /></template>
        新建配置
      </SpAButton>
    </template>
    <SpAlert type="info" :show-icon="true" title="密钥仅可写入或轮换，页面不会读取、复制或回显密钥内容。" />
    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :data="configs"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    >
      <template #entryMode="{ record }">{{ entryModeLabels[record.entryMode] || record.entryMode }}</template>
      <template #bindingPolicy="{ record }">{{ bindingPolicyLabels[record.bindingPolicy] || record.bindingPolicy }}</template>
      <template #secretState="{ record }">
        <SpATag :color="record.hasSecret ? 'success' : 'orange'">{{ record.secretState }}</SpATag>
      </template>
      <template #secretVersion="{ record }">{{ record.secretVersion || '-' }}</template>
      <template #status="{ record }">
        <SpASwitch :checked="record.status" :loading="statusChangingId === record.id" @change="changeStatus(record as any, $event)" />
      </template>
      <template #operation="{ record }">
        <SpAButton color="primary" variant="text" size="small" @click="openConfigDialog(record as any)">编辑</SpAButton>
        <SpAButton size="small" @click="openSecretDialog(record as any)">写入/轮换密钥</SpAButton>
        <SpAPopconfirm
          :title="`删除“${record.displayName || record.configCode}”后将无法用于社交登录，是否继续？`"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          ok-text="删除"
          @confirm="deleteConfig(record as any)"
        >
          <SpAButton size="small" type="text" danger>删除</SpAButton>
        </SpAPopconfirm>
      </template>
    </SpTable>
  </SpACard>
  <SpEditModal
    v-model:open="configDialogVisible"
    :title="editFormTitle"
    :data="editParam"
    :config="editFormConfig"
    @event="handleEditEvent"
  />
  <SpAModal v-model:open="secretDialogVisible" title="写入或轮换客户端密钥" :mask-closable="false" @ok="saveSecret">
    <SpAlert type="warning" :show-icon="true" title="提交后密钥不会再次显示。" />
    <SpAInputPassword v-model:value="clientSecret" class="secret-input" placeholder="输入新的客户端密钥" />
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import {
    deleteSocialProviderConfig,
    pageSocialProviderConfigs,
    updateSocialProviderConfigStatus,
    writeSocialProviderConfigSecret,
    type SocialProviderConfig,
  } from '@/api/social-provider-config';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/social-provider-config.json';
  import editConfig from './data-config.json';

  const entryModeLabels: Record<string, string> = {
    SELECT: '用户选择',
    DEFAULT: '默认入口',
    AUTO_REDIRECT: '自动跳转',
  };
  const bindingPolicyLabels: Record<string, string> = {
    REQUIRE_EXISTING: '仅已绑定用户',
    SELF_SERVICE_BIND: '用户自助绑定',
    AUTO_REGISTER: '自动注册',
  };
  const { loading, setLoading } = useLoading(true);
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const configs = ref<SocialProviderConfig[]>([]);
  const pageTotal = ref(0);
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const editFormConfig = editConfig as unknown as FormRecord;
  const secretDialogVisible = ref(false);
  const selectedConfig = ref<SocialProviderConfig>();
  const clientSecret = ref('');
  const configDialogVisible = ref(false);
  const editFormTitle = ref('新建租户社交配置');
  const editParam = ref<Record<string, unknown>>({});
  const editingConfig = ref<SocialProviderConfig>();
  const statusChangingId = ref<number>();

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const pageData = await pageSocialProviderConfigs(pageParam.value);
      configs.value = pageData.records;
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLoading(false);
    }
  };

  const openSecretDialog = (config: SocialProviderConfig) => {
    selectedConfig.value = config;
    clientSecret.value = '';
    secretDialogVisible.value = true;
  };

  const openConfigDialog = (config?: SocialProviderConfig) => {
    editingConfig.value = config ? { ...config } : undefined;
    editFormTitle.value = config ? '编辑租户社交配置' : '新建租户社交配置';
    editParam.value = config
      ? { ...config }
      : {
          entryMode: 'SELECT',
          bindingPolicy: 'REQUIRE_EXISTING',
          displayOrder: 0,
          allowedScopes: '',
          adapterSettings: '',
        };
    configDialogVisible.value = true;
  };

  const closeConfigDialog = () => {
    configDialogVisible.value = false;
    editingConfig.value = undefined;
    editParam.value = {};
  };

  const changeStatus = async (config: SocialProviderConfig, status: string | number | boolean) => {
    statusChangingId.value = config.id;
    try {
      await updateSocialProviderConfigStatus(config.id, Boolean(status));
      Message.success(status ? '已启用' : '已停用');
      await loadConfigs();
    } finally {
      statusChangingId.value = undefined;
    }
  };

  const deleteConfig = async (config: SocialProviderConfig) => {
    await deleteSocialProviderConfig(config.id);
    Message.success('配置已删除');
    await loadConfigs();
  };

  const saveSecret = async () => {
    if (!selectedConfig.value || !clientSecret.value.trim()) {
      Message.warning('请输入客户端密钥');
      return false;
    }
    await writeSocialProviderConfigSecret(selectedConfig.value.id, clientSecret.value);
    clientSecret.value = '';
    Message.success('密钥已写入');
    secretDialogVisible.value = false;
    await loadConfigs();
    return true;
  };

  const handleEditEvent = useEventHandle({
    success: loadConfigs,
    afterClose: closeConfigDialog,
  });

  const handleTableEvent = useEventHandle({
    search: loadConfigs,
  });

  loadConfigs();
</script>

<style lang="less" scoped>
  .secret-input {
    margin-top: 16px;
  }
</style>
