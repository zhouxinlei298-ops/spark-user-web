<template>
  <div class="provider-page">
    <header class="provider-page__head">
      <div>
        <h3>身份提供方</h3>
        <span>平台目录与租户接入配置</span>
      </div>
      <div class="provider-page__head-actions">
        <SpAButton :loading="loading" @click="fetchAll">
          <template #icon><SpIcon name="icon-refresh" /></template>
          刷新
        </SpAButton>
        <SpAButton color="primary" variant="solid" @click="openCreateDialog">
          <template #icon><SpIcon name="icon-plus" /></template>
          新建供应商
        </SpAButton>
      </div>
    </header>

    <SpAlert
      type="info"
      :show-icon="true"
      class="provider-page__alert"
      title="供应商编码、适配器与 JustAuth source 由平台白名单控制；租户不能自定义实现类或端点。密钥只写入或轮换，不读取、不回显。"
    />

    <div class="provider-cards">
      <button
        v-for="provider in providers"
        :key="provider.id"
        type="button"
        class="provider-card"
        :class="{ 'is-active': provider.id === selectedProviderId }"
        @click="selectedProviderId = provider.id"
      >
        <span class="provider-card__logo">{{ logoText(provider) }}</span>
        <span class="provider-card__body">
          <b>{{ provider.displayName || provider.providerCode }}</b>
          <small>{{ provider.adapterType }} · {{ provider.adapterSource }}</small>
        </span>
        <SpATag :color="providerTag(provider).color">{{ providerTag(provider).text }}</SpATag>
        <span class="provider-card__footer">
          <span>配置 {{ configsOf(provider.id).length }}</span>
          <span>{{ providerFooter(provider) }}</span>
        </span>
      </button>
      <div v-if="!providers.length && !loading" class="provider-empty" style="grid-column: 1 / -1"> 平台目录暂无供应商，可先新建。 </div>
    </div>

    <div v-if="selectedProvider" class="provider-grid">
      <section class="provider-panel">
        <header class="provider-panel__head">
          <div>
            <b>{{ selectedProvider.displayName || selectedProvider.providerCode }}配置</b>
            <span>
              {{
                selectedConfig
                  ? `${selectedConfig.configCode} · 平台供应商：${selectedProvider.providerCode}`
                  : `平台供应商：${selectedProvider.providerCode}`
              }}
            </span>
          </div>
          <div class="provider-panel__actions">
            <SpAButton @click="openEditDialog(selectedProvider)">编辑供应商</SpAButton>
            <SpAPopconfirm
              :title="`删除“${selectedProvider.displayName || selectedProvider.providerCode}”后不可恢复；已被租户接入配置引用的供应商会被拒绝删除，是否继续？`"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="删除"
              @confirm="deleteProvider(selectedProvider)"
            >
              <SpAButton type="dashed" danger>删除供应商</SpAButton>
            </SpAPopconfirm>
            <SpAButton v-if="selectedConfig" @click="openConfigDialog(selectedConfig)">编辑配置</SpAButton>
            <SpAPopconfirm
              v-if="selectedConfig"
              :title="`删除“${selectedConfig.displayName || selectedConfig.configCode}”后将无法用于社交登录，是否继续？`"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="删除"
              @confirm="deleteConfig(selectedConfig)"
            >
              <SpAButton type="dashed" danger>删除配置</SpAButton>
            </SpAPopconfirm>
            <SpAButton color="primary" variant="solid" @click="openConfigDialog()">
              {{ selectedConfig ? '新增配置' : '接入配置' }}
            </SpAButton>
          </div>
        </header>

        <template v-if="selectedConfig">
          <div class="provider-form-grid">
            <div
              ><span>入口方式</span><b>{{ entryModeLabels[selectedConfig.entryMode] || selectedConfig.entryMode || '-' }}</b></div
            >
            <div
              ><span>绑定策略</span
              ><b>{{ bindingPolicyLabels[selectedConfig.bindingPolicy] || selectedConfig.bindingPolicy || '-' }}</b></div
            >
            <div
              ><span>展示顺序</span><b>{{ selectedConfig.displayOrder ?? '-' }}</b></div
            >
            <div
              ><span>允许 Scope</span><b>{{ selectedConfig.allowedScopes || '-' }}</b></div
            >
          </div>
          <div class="provider-secret">
            <span class="provider-secret__icon"><SpIcon name="icon-lock" /></span>
            <div class="provider-secret__body">
              <b>客户端密钥</b>
              <span>
                {{ selectedConfig.secretState || '未配置' }} · 版本 {{ selectedConfig.secretVersion || '-' }} · 最近轮换
                {{ selectedConfig.secretUpdatedAt || '-' }}
              </span>
            </div>
            <SpATag :color="selectedConfig.hasSecret ? 'success' : 'orange'">
              {{ selectedConfig.hasSecret ? '已配置' : '未配置' }}
            </SpATag>
            <div class="provider-secret__actions">
              <SpAButton color="primary" variant="solid" size="small" @click="openSecretDialog(selectedConfig)">写入 / 轮换</SpAButton>
            </div>
          </div>
          <div class="provider-health">
            <div
              ><span>配置状态</span
              ><b :class="{ 'is-success': selectedConfig.status }">{{ selectedConfig.status ? '已启用' : '已停用' }}</b></div
            >
            <div
              ><span>密钥状态</span><b>{{ selectedConfig.secretState || '-' }}</b></div
            >
            <div
              ><span>公开 ID</span><b>{{ selectedConfig.publicId || '-' }}</b></div
            >
            <div
              ><span>绑定用户</span><b>{{ bindingTotal }}</b></div
            >
          </div>
        </template>
        <div v-else class="provider-empty">该供应商尚未被当前租户接入；点击「接入配置」完成接入。</div>
      </section>

      <aside class="provider-bindings">
        <header class="provider-bindings__head">
          <b>最近绑定</b>
          <span>外部 subject 已脱敏</span>
        </header>
        <div v-if="bindings.length" class="provider-bindings__list">
          <div v-for="binding in bindings" :key="binding.id" class="provider-binding">
            <div class="provider-binding__user">
              <i>{{ (binding.displayName || '?').slice(0, 1) }}</i>
              <div class="provider-binding__meta">
                <b>{{ binding.displayName || '未命名用户' }}</b>
                <span class="provider-binding__subject">{{ binding.providerSubjectMasked }}</span>
              </div>
            </div>
            <SpATag :color="binding.status ? 'success' : 'default'">{{ binding.status ? '有效' : '已解绑' }}</SpATag>
          </div>
        </div>
        <div v-else class="provider-empty">{{ selectedConfig ? '暂无绑定记录' : '选择已接入的供应商后查看绑定' }}</div>
      </aside>
    </div>

    <SpAModal
      v-model:open="editDialogVisible"
      :title="editingProvider ? '编辑供应商目录' : '新建供应商目录'"
      width="760px"
      :mask-closable="false"
      @ok="saveProvider"
    >
      <SpAlert
        type="warning"
        :show-icon="true"
        class="dialog-alert"
        :title="
          editingProvider
            ? '供应商编码、适配器类型和 JustAuth source 由服务端白名单控制，不能在此修改。'
            : 'JustAuth source 必须从服务端已注册的可选项中选择；服务端会拒绝未知 source、实现类、包名和自定义端点。'
        "
      />
      <div class="provider-dialog-body provider-provider-form">
        <SpAForm :model="providerForm" layout="vertical">
          <SpAFormItem label="供应商编码" required>
            <SpAInput v-model:value="providerForm.providerCode" :disabled="Boolean(editingProvider)" placeholder="例如 dingtalk-new" />
          </SpAFormItem>
          <SpAFormItem label="适配器"><SpAInput v-model:value="providerForm.adapterType" disabled /></SpAFormItem>
          <SpAFormItem v-if="editingProvider" label="JustAuth source">
            <SpAInput v-model:value="providerForm.adapterSource" disabled />
          </SpAFormItem>
          <SpAFormItem v-else label="JustAuth source" required>
            <SpASelect
              v-model:value="providerForm.adapterSource"
              :loading="justAuthSourcesLoading"
              :options="justAuthSourceOptions"
              show-search
              placeholder="请选择服务端支持的 JustAuth source"
            />
          </SpAFormItem>
          <SpAFormItem label="展示名称" required>
            <SpAInput v-model:value="providerForm.displayName" :max-length="80" show-count />
          </SpAFormItem>
          <SpAFormItem label="图标地址">
            <SpAInput v-model:value="providerForm.icon" :max-length="500" placeholder="可选，仅用于登录入口展示" />
          </SpAFormItem>
          <SpAFormItem v-if="!editingProvider" class="provider-provider-form__full" label="初始状态">
            <SpASwitch v-model:checked="providerForm.status" />
          </SpAFormItem>
          <SpAFormItem v-else class="provider-provider-form__full" label="目录状态">
            <SpASwitch
              :checked="editingProvider.status"
              :loading="statusChangingId === editingProvider.id"
              @change="changeEditingProviderStatus"
            />
            <span class="provider-status-hint">停用后所有租户的该登录入口都会关闭。</span>
          </SpAFormItem>
        </SpAForm>
      </div>
    </SpAModal>

    <SpEditModal
      v-model:open="configDialogVisible"
      :title="configDialogTitle"
      :data="configEditParam"
      :config="configEditConfig"
      @event="handleConfigEvent"
    />

    <SpAModal v-model:open="secretDialogVisible" title="写入或轮换客户端密钥" :mask-closable="false" @ok="saveSecret">
      <div class="provider-dialog-body">
        <SpAlert type="warning" :show-icon="true" title="提交后密钥不会再次显示。" />
        <SpAInputPassword v-model:value="clientSecret" class="secret-input" placeholder="输入新的客户端密钥" />
      </div>
    </SpAModal>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message, Modal } from 'antdv-next';
  import {
    type JustAuthSourceOption,
    listJustAuthSources,
    deleteSocialProvider,
    listSocialProviders,
    saveSocialProvider,
    type SocialProvider,
    type SocialProviderSaveInput,
    updateSocialProvider,
  } from '@/api/social-provider';
  import {
    deleteSocialProviderConfig,
    listAllSocialProviderConfigs,
    writeSocialProviderConfigSecret,
    type SocialProviderConfig,
  } from '@/api/social-provider-config';
  import { pageSocialUserBindings, type SocialUserBinding } from '@/api/social-user-binding';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord } from '@/types';
  import configEditJson from '@/views/tenant-config/settings/identity-sources/module/data-config.json';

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
  const providers = ref<SocialProvider[]>([]);
  const configs = ref<SocialProviderConfig[]>([]);
  const bindings = ref<SocialUserBinding[]>([]);
  const bindingTotal = ref(0);
  const selectedProviderId = ref<number>();
  const selectedConfigId = ref<number>();
  const statusChangingId = ref<number>();

  const editDialogVisible = ref(false);
  const editingProvider = ref<SocialProvider>();
  const justAuthSourcesLoading = ref(false);
  const justAuthSourceOptions = ref<JustAuthSourceOption[]>([]);
  const emptyProviderForm = (): SocialProviderSaveInput => ({
    providerCode: '',
    adapterType: 'JUSTAUTH',
    adapterSource: '',
    displayName: '',
    icon: '',
    status: true,
  });
  const providerForm = ref<SocialProviderSaveInput>(emptyProviderForm());

  const configDialogVisible = ref(false);
  const configDialogTitle = ref('新建租户社交配置');
  const configEditParam = ref<Record<string, unknown>>({});
  const configEditConfig = configEditJson as unknown as FormRecord;

  const secretDialogVisible = ref(false);
  const clientSecret = ref('');

  const selectedProvider = computed(() => providers.value.find((item) => item.id === selectedProviderId.value));
  const configsOf = (providerId: number) => configs.value.filter((item) => item.providerId === providerId);
  const selectedConfig = computed(() => configs.value.find((item) => item.id === selectedConfigId.value));

  const logoText = (provider: SocialProvider) => {
    const name = provider.displayName || provider.providerCode || '?';
    return /^[A-Za-z]/.test(name) ? name.slice(0, 2).toUpperCase() : name.slice(0, 1);
  };

  const providerTag = (provider: SocialProvider) => {
    if (!provider.status) return { text: '已停用', color: 'default' };
    if (configsOf(provider.id).length > 0) return { text: '已接入', color: 'success' };
    return { text: '未接入', color: 'default' };
  };

  const providerFooter = (provider: SocialProvider) => {
    const first = configsOf(provider.id)[0];
    return first ? `入口：${entryModeLabels[first.entryMode] || first.entryMode}` : '仅平台可用';
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [providerList, allConfigs] = await Promise.all([listSocialProviders(), listAllSocialProviderConfigs()]);
      providers.value = Array.isArray(providerList) ? providerList : [];
      configs.value = allConfigs.records;
      if (!providers.value.some((item) => item.id === selectedProviderId.value)) {
        selectedProviderId.value = providers.value[0]?.id;
      }
      const providerConfigs = selectedProviderId.value === undefined ? [] : configsOf(selectedProviderId.value);
      if (!providerConfigs.some((item) => item.id === selectedConfigId.value)) {
        selectedConfigId.value = providerConfigs[0]?.id;
      }
    } catch {
      Message.error('加载身份提供方目录失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const loadBindings = async () => {
    if (!selectedConfig.value) {
      bindings.value = [];
      bindingTotal.value = 0;
      return;
    }
    try {
      const pageData = await pageSocialUserBindings({ current: 1, size: 5 }, { providerConfigId: selectedConfig.value.id });
      bindings.value = Array.isArray(pageData?.records) ? pageData.records : [];
      bindingTotal.value = Number.parseInt(String(pageData?.total ?? 0), 10);
    } catch {
      bindings.value = [];
      bindingTotal.value = 0;
    }
  };

  watch(selectedProviderId, () => {
    const providerConfigs = selectedProviderId.value === undefined ? [] : configsOf(selectedProviderId.value);
    selectedConfigId.value = providerConfigs[0]?.id;
  });

  watch(selectedConfigId, loadBindings, { immediate: true });

  const loadJustAuthSourceOptions = async () => {
    justAuthSourcesLoading.value = true;
    try {
      justAuthSourceOptions.value = await listJustAuthSources();
    } catch {
      justAuthSourceOptions.value = [];
      Message.error('加载 JustAuth source 可选项失败，请稍后重试');
    } finally {
      justAuthSourcesLoading.value = false;
    }
  };

  const openCreateDialog = async () => {
    editingProvider.value = undefined;
    providerForm.value = emptyProviderForm();
    editDialogVisible.value = true;
    await loadJustAuthSourceOptions();
  };

  const openEditDialog = (provider: SocialProvider) => {
    editingProvider.value = { ...provider };
    providerForm.value = {
      providerCode: provider.providerCode,
      adapterType: provider.adapterType,
      adapterSource: provider.adapterSource,
      displayName: provider.displayName,
      icon: provider.icon || '',
      status: provider.status,
    };
    editDialogVisible.value = true;
  };

  const applyProviderStatus = async (provider: SocialProvider, status: boolean) => {
    statusChangingId.value = provider.id;
    try {
      await updateSocialProvider({
        id: provider.id,
        providerCode: provider.providerCode,
        adapterType: provider.adapterType,
        adapterSource: provider.adapterSource,
        displayName: provider.displayName,
        icon: provider.icon || '',
        status,
      });
      Message.success(status ? '供应商已启用' : '供应商已停用');
      await fetchAll();
    } finally {
      statusChangingId.value = undefined;
    }
  };

  const changeProviderStatus = (provider: SocialProvider, status: string | number | boolean) => {
    const nextStatus = Boolean(status);
    if (nextStatus === provider.status) return;
    Modal.confirm({
      title: nextStatus ? '确认启用供应商' : '确认停用供应商',
      content: nextStatus
        ? `启用“${provider.displayName || provider.providerCode}”后，已配置且具备有效密钥的租户可能展示该登录入口，是否继续？`
        : `停用“${provider.displayName || provider.providerCode}”后，所有租户的该登录入口都会关闭，是否继续？`,
      onOk: () => applyProviderStatus(provider, nextStatus),
    });
  };

  const deleteProvider = async (provider: SocialProvider) => {
    // 业务失败（如被租户配置引用）由 httpClient 全局 onBusinessError 统一 toast 服务端原因，这里不重复弹错。
    await deleteSocialProvider(provider.id);
    Message.success('供应商已删除');
    if (selectedProviderId.value === provider.id) selectedProviderId.value = undefined;
    await fetchAll();
  };

  const changeEditingProviderStatus = (status: string | number | boolean) => {
    if (!editingProvider.value) return;
    changeProviderStatus(editingProvider.value, status);
  };

  const saveProvider = async () => {
    const form = providerForm.value;
    if (!form.providerCode.trim() || !form.adapterSource.trim() || !form.displayName.trim()) {
      Message.warning('请填写供应商编码、JustAuth source 和展示名称');
      return false;
    }
    if (editingProvider.value) {
      await updateSocialProvider({
        ...form,
        id: editingProvider.value.id,
        providerCode: editingProvider.value.providerCode,
        adapterType: editingProvider.value.adapterType,
        adapterSource: editingProvider.value.adapterSource,
        status: editingProvider.value.status,
      });
      Message.success('供应商目录已更新');
    } else {
      await saveSocialProvider({
        ...form,
        providerCode: form.providerCode.trim().toLowerCase(),
        adapterSource: form.adapterSource.trim(),
        displayName: form.displayName.trim(),
        icon: form.icon?.trim() || undefined,
      });
      Message.success('供应商已创建');
    }
    editDialogVisible.value = false;
    await fetchAll();
    return true;
  };

  const openConfigDialog = (config?: SocialProviderConfig) => {
    if (!selectedProvider.value) return;
    configDialogTitle.value = config ? '编辑租户社交配置' : '新建租户社交配置';
    configEditParam.value = config
      ? { ...config }
      : {
          providerId: selectedProvider.value.id,
          entryMode: 'SELECT',
          bindingPolicy: 'REQUIRE_EXISTING',
          displayOrder: 0,
          allowedScopes: '',
        };
    configDialogVisible.value = true;
  };

  const closeConfigDialog = () => {
    configDialogVisible.value = false;
    configEditParam.value = {};
  };

  const handleConfigEvent = useEventHandle({
    success: async () => {
      closeConfigDialog();
      await fetchAll();
      await loadBindings();
    },
    afterClose: closeConfigDialog,
  });

  const deleteConfig = async (config: SocialProviderConfig) => {
    await deleteSocialProviderConfig(config.id);
    Message.success('配置已删除');
    await fetchAll();
  };

  const openSecretDialog = (config: SocialProviderConfig) => {
    selectedConfigId.value = config.id;
    clientSecret.value = '';
    secretDialogVisible.value = true;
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
    await fetchAll();
    await loadBindings();
    return true;
  };

  fetchAll();
</script>

<style lang="less" scoped>
  .provider-status-hint {
    margin-left: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .dialog-alert {
    margin-bottom: 16px;
  }

  .provider-provider-form :deep(.ant-form) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 24px;
  }

  .provider-provider-form :deep(.ant-form-item) {
    margin-bottom: 0;
  }

  .provider-provider-form__full {
    grid-column: 1 / -1;
  }

  .secret-input {
    margin-top: 16px;
  }
</style>
