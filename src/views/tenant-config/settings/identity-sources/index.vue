<template>
  <div class="provider-page identity-sources-page">
    <header class="provider-page__head">
      <div>
        <h3>租户身份源</h3>
        <span>当前租户已接入的身份源与登录入口</span>
      </div>
      <div class="provider-page__head-actions">
        <SpAInput v-model:value="keyword" placeholder="搜索配置名称 / 编码" allow-clear style="width: 200px" />
        <SpASelect v-model:value="statusFilter" placeholder="全部状态" allow-clear style="width: 130px" :options="STATUS_OPTIONS" />
        <SpAButton :loading="loading" @click="fetchAll">
          <template #icon><SpIcon name="icon-refresh" /></template>
          刷新
        </SpAButton>
        <SpAButton color="primary" variant="solid" @click="openConfigDialog()">
          <template #icon><SpIcon name="icon-plus" /></template>
          新建配置
        </SpAButton>
      </div>
    </header>

    <SpAlert
      type="info"
      :show-icon="true"
      class="provider-page__alert"
      title="密钥仅可写入或轮换，页面不会读取、复制或回显密钥内容。供应商目录由平台白名单控制，租户不能自定义实现类或端点。"
    />

    <div class="provider-cards">
      <button
        v-for="config in filteredConfigs"
        :key="config.id"
        type="button"
        class="provider-card"
        :class="{ 'is-active': config.id === selectedConfigId }"
        @click="selectedConfigId = config.id"
      >
        <span class="provider-card__logo">{{ logoText(config) }}</span>
        <span class="provider-card__body">
          <b>{{ config.displayName || providerOf(config)?.displayName || config.configCode }}</b>
          <small>{{ config.configCode }} · {{ providerOf(config)?.providerCode || `#${config.providerId}` }}</small>
        </span>
        <SpATag :color="config.status ? 'success' : 'default'">{{ config.status ? '已启用' : '已停用' }}</SpATag>
        <span class="provider-card__footer">
          <span>入口：{{ entryModeLabels[config.entryMode] || config.entryMode || '-' }}</span>
          <span>绑定：{{ bindingPolicyLabels[config.bindingPolicy] || config.bindingPolicy || '-' }}</span>
        </span>
      </button>
      <div v-if="!filteredConfigs.length && !loading" class="provider-empty" style="grid-column: 1 / -1">
        {{ configs.length ? '没有符合筛选条件的身份源。' : '当前租户尚未接入身份源，点击「新建配置」完成接入。' }}
      </div>
    </div>

    <div v-if="selectedConfig" class="provider-grid">
      <section class="provider-panel">
        <header class="provider-panel__head">
          <div>
            <b>{{ selectedConfig.displayName || selectedConfig.configCode }}</b>
            <span>
              {{ selectedConfig.configCode }} · 平台供应商：{{
                providerOf(selectedConfig)?.providerCode || `#${selectedConfig.providerId}`
              }}
            </span>
          </div>
          <div class="provider-panel__actions">
            <SpASwitch
              :checked="selectedConfig.status"
              :loading="statusChangingId === selectedConfig.id"
              checked-children="启用"
              un-checked-children="停用"
              @change="changeStatus(selectedConfig, $event)"
            />
            <SpAButton @click="openConfigDialog(selectedConfig)">编辑配置</SpAButton>
            <SpAPopconfirm
              :title="`删除“${selectedConfig.displayName || selectedConfig.configCode}”后将无法用于社交登录，是否继续？`"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="删除"
              @confirm="deleteConfig(selectedConfig)"
            >
              <SpAButton danger>删除</SpAButton>
            </SpAPopconfirm>
          </div>
        </header>

        <div class="provider-form-grid">
          <div>
            <span>入口方式</span><b>{{ entryModeLabels[selectedConfig.entryMode] || selectedConfig.entryMode || '-' }}</b>
          </div>
          <div>
            <span>绑定策略</span><b>{{ bindingPolicyLabels[selectedConfig.bindingPolicy] || selectedConfig.bindingPolicy || '-' }}</b>
          </div>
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
          <div>
            <span>配置状态</span><b :class="{ 'is-success': selectedConfig.status }">{{ selectedConfig.status ? '已启用' : '已停用' }}</b>
          </div>
          <div
            ><span>密钥状态</span><b>{{ selectedConfig.secretState || '-' }}</b></div
          >
          <div
            ><span>绑定用户</span><b>{{ bindingTotal }}</b></div
          >
          <div
            ><span>公开 ID</span><b>{{ selectedConfig.publicId || '-' }}</b></div
          >
        </div>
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
        <div v-else class="provider-empty">暂无绑定记录</div>
      </aside>
    </div>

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
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import type { FormRecord } from '@/types';
  import { listSocialProviders, type SocialProvider } from '@/api/social-provider';
  import {
    deleteSocialProviderConfig,
    listAllSocialProviderConfigs,
    updateSocialProviderConfigStatus,
    writeSocialProviderConfigSecret,
    type SocialProviderConfig,
  } from '@/api/social-provider-config';
  import { pageSocialUserBindings, type SocialUserBinding } from '@/api/social-user-binding';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import editConfig from './module/data-config.json';

  const STATUS_OPTIONS = [
    { value: 'true', label: '启用' },
    { value: 'false', label: '停用' },
  ];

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
  const selectedConfigId = ref<number>();
  const keyword = ref('');
  const statusFilter = ref<'true' | 'false'>();
  const statusChangingId = ref<number>();

  const secretDialogVisible = ref(false);
  const clientSecret = ref('');
  const configDialogVisible = ref(false);
  const editFormTitle = ref('新建租户社交配置');
  const editParam = ref<Record<string, unknown>>({});
  const editFormConfig = editConfig as unknown as FormRecord;

  const providerOf = (config: SocialProviderConfig) => providers.value.find((item) => item.id === config.providerId);
  const selectedConfig = computed(() => configs.value.find((item) => item.id === selectedConfigId.value));

  const filteredConfigs = computed(() => {
    const text = keyword.value.trim().toLowerCase();
    return configs.value.filter((config) => {
      if (statusFilter.value !== undefined && config.status !== (statusFilter.value === 'true')) return false;
      if (!text) return true;
      const provider = providerOf(config);
      return [config.displayName, config.configCode, provider?.displayName, provider?.providerCode]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(text));
    });
  });

  const logoText = (config: SocialProviderConfig) => {
    const provider = providerOf(config);
    const name = config.displayName || provider?.displayName || provider?.providerCode || '?';
    return /^[A-Za-z]/.test(name) ? name.slice(0, 2).toUpperCase() : name.slice(0, 1);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [providerList, allConfigs] = await Promise.all([listSocialProviders(), listAllSocialProviderConfigs()]);
      providers.value = Array.isArray(providerList) ? providerList : [];
      configs.value = allConfigs.records;
      if (!configs.value.some((item) => item.id === selectedConfigId.value)) {
        selectedConfigId.value = configs.value[0]?.id;
      }
    } catch {
      Message.error('加载租户身份源失败，请重试');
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

  watch(selectedConfigId, loadBindings, { immediate: true });

  const openSecretDialog = (config: SocialProviderConfig) => {
    selectedConfigId.value = config.id;
    clientSecret.value = '';
    secretDialogVisible.value = true;
  };

  // 浅拷贝回填，避免 EditModal 引用污染（AGENTS.md 规则）
  const openConfigDialog = (config?: SocialProviderConfig) => {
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
    editParam.value = {};
  };

  const changeStatus = async (config: SocialProviderConfig, status: string | number | boolean) => {
    statusChangingId.value = config.id;
    try {
      await updateSocialProviderConfigStatus(config.id, Boolean(status));
      Message.success(status ? '已启用' : '已停用');
      await fetchAll();
    } finally {
      statusChangingId.value = undefined;
    }
  };

  const deleteConfig = async (config: SocialProviderConfig) => {
    await deleteSocialProviderConfig(config.id);
    Message.success('配置已删除');
    await fetchAll();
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

  const handleEditEvent = useEventHandle({
    success: async () => {
      await fetchAll();
      await loadBindings();
    },
    afterClose: closeConfigDialog,
  });

  fetchAll();
</script>

<style lang="less" scoped>
  .secret-input {
    margin-top: 16px;
  }
</style>
