<template>
  <div class="tenant-interaction-frontend-page">
    <SpAlert class="page-alert" show-icon type="info" title="登记表由部署配置下发且只读；绑定入口在右上角，发布时会由后端递增发布版本。" />

    <SpACard class="panel" title="交互页前端登记表" :styles="{ body: { paddingTop: '16px' } }">
      <template #extra>
        <SpAButton type="primary" :loading="tenantLoading" @click="openBinding">绑定前端应用</SpAButton>
      </template>
      <SpATable
        :data-source="registry"
        :columns="registryColumns"
        :loading="registryLoading"
        :pagination="false"
        row-key="appId"
        size="small"
      >
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'pages'">
            <SpASpace v-if="record.pages.length" wrap>
              <SpATag v-for="page in record.pages" :key="page.type" :title="page.path">
                {{ page.type }}
              </SpATag>
            </SpASpace>
            <span v-else>—</span>
          </template>
          <template v-if="column.key === 'status'">
            <SpATag :color="record.status === 'ACTIVE' ? 'success' : 'warning'">
              {{ record.status === 'ACTIVE' ? '生效中' : '排水中' }}
            </SpATag>
          </template>
          <template v-if="column.key === 'defaultFrontend'">
            <SpATag v-if="record.defaultFrontend" color="blue">默认</SpATag>
            <span v-else>—</span>
          </template>
          <template v-if="column.key === 'binding'">
            <SpATag v-if="tenantBindingOf(record.appId)" color="success"> 已绑定：{{ tenantBindingOf(record.appId) }} </SpATag>
            <span v-else>—</span>
          </template>
        </template>
      </SpATable>
    </SpACard>

    <SpAModal
      v-model:open="bindingVisible"
      title="绑定前端应用"
      :width="640"
      ok-text="确认绑定"
      cancel-text="取消"
      :confirm-loading="saving"
      @ok="save"
      @cancel="closeBinding"
    >
      <SpAForm
        ref="bindingFormRef"
        class="binding-form"
        :model="binding"
        :rules="bindingRules"
        label-position="right"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <SpAFormItem label="租户" name="tenantId">
          <SpASelect
            v-model:value="binding.tenantId"
            class="tenant-select"
            show-search
            allow-clear
            option-filter-prop="label"
            :options="tenantOptions"
            :loading="tenantLoading || detailLoading"
            placeholder="请选择租户"
            @change="loadBinding"
          />
        </SpAFormItem>
        <SpAFormItem label="租户名称">
          <SpAInput :value="binding.tenantName || '未绑定'" disabled />
        </SpAFormItem>
        <SpAFormItem label="前端" name="frontendAppId">
          <SpASelect
            v-model:value="binding.frontendAppId"
            :options="frontendOptions"
            :loading="registryLoading"
            placeholder="请选择交互页前端"
          />
        </SpAFormItem>
        <SpAFormItem label="绑定状态" name="status">
          <SpASelect v-model:value="binding.status" :options="statusOptions" placeholder="请选择绑定状态" />
          <template #extra>{{ statusHelp }}</template>
        </SpAFormItem>
        <SpAFormItem label="发布版本">
          <SpAInput :value="binding.publishedVersion === undefined ? '未发布' : String(binding.publishedVersion)" disabled />
        </SpAFormItem>
        <SpAFormItem label="乐观锁版本">
          <SpAInput :value="binding.version === undefined ? '新建绑定' : String(binding.version)" disabled />
        </SpAFormItem>
      </SpAForm>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import type { FormInstance, Rule as FieldRule } from 'antdv-next';
  import {
    getInteractionFrontendRegistry,
    getTenantInteractionFrontendDetail,
    saveTenantInteractionFrontend,
    type InteractionFrontendVO,
    type TenantInteractionFrontendStatus,
    type TenantInteractionFrontendVO,
  } from '@/api/tenant-interaction-frontend';
  import { list as listTenants } from '@/api/tenant';
  import type { TenantInfo } from '@/types/tenantInfo';

  const registryColumns = [
    { title: '应用 ID', dataIndex: 'appId', width: 150 },
    { title: 'Origin', dataIndex: 'origin', width: 240 },
    { title: 'Base Path', dataIndex: 'basePath', width: 120 },
    { title: '契约版本', dataIndex: 'contractVersion', width: 90 },
    { title: '支持页面', key: 'pages', width: 240 },
    { title: '状态', key: 'status', width: 90 },
    { title: '默认', key: 'defaultFrontend', width: 80 },
    { title: '当前绑定', key: 'binding', width: 200 },
  ];

  const statusOptions = [
    { label: '草稿', value: 'DRAFT' },
    { label: '已发布', value: 'PUBLISHED' },
    { label: '已禁用', value: 'DISABLED' },
  ] as Array<{ label: string; value: TenantInteractionFrontendStatus }>;

  const statusMeta: Record<TenantInteractionFrontendStatus, { label: string; color: string }> = {
    DRAFT: { label: '草稿', color: 'warning' },
    PUBLISHED: { label: '已发布', color: 'success' },
    DISABLED: { label: '已禁用', color: 'default' },
  };

  const statusHelpText: Record<TenantInteractionFrontendStatus, string> = {
    DRAFT: '配置保留但运行时不解析。',
    PUBLISHED: '租户交互页使用该前端。',
    DISABLED: '绑定显式停用，运行时回退默认前端。',
  };

  const bindingRules: Record<string, FieldRule[]> = {
    tenantId: [{ required: true, message: '请选择租户', trigger: 'change' }],
    frontendAppId: [{ required: true, message: '请选择交互页前端', trigger: 'change' }],
    status: [{ required: true, message: '请选择绑定状态', trigger: 'change' }],
  };

  const registryLoading = ref(false);
  const detailLoading = ref(false);
  const saving = ref(false);
  const bindingVisible = ref(false);
  const registry = ref<InteractionFrontendVO[]>([]);
  const tenants = ref<TenantInfo[]>([]);
  const tenantLoading = ref(false);
  const binding = ref<TenantInteractionFrontendVO>({
    tenantId: '',
    frontendAppIds: [],
  });
  const bindingFormRef = ref<FormInstance>();

  // 租户下拉与右上角租户切换器同源（/admin/tenant/list），名称与 ID 都参与本地过滤。
  const tenantOptions = computed(() =>
    tenants.value.map((tenant) => ({
      label: `${tenant.name || tenant.tenantId}（${tenant.tenantId}）`,
      value: tenant.tenantId,
    })),
  );

  const frontendOptions = computed(() =>
    binding.value.frontendAppIds.map((appId) => ({
      label: appId,
      value: appId,
    })),
  );

  const hasBinding = computed(() => binding.value.version !== undefined);

  const statusHelp = computed(() => {
    if (!binding.value.status) {
      return 'PUBLISHED 会触发发布版本递增，运行时只解析已发布绑定。';
    }
    return `${statusMeta[binding.value.status].label}：${statusHelpText[binding.value.status]}`;
  });

  // 登记表「当前绑定」列：编辑弹框当前加载的租户绑定指向哪个前端。
  const tenantBindingOf = (appId: string) => {
    if (!binding.value.tenantId || binding.value.frontendAppId !== appId || !binding.value.version) {
      return undefined;
    }
    return binding.value.tenantName || binding.value.tenantId;
  };

  function applyDefaultFrontend() {
    if (binding.value.frontendAppId) {
      return;
    }
    binding.value.frontendAppId = registry.value.find((item) => item.defaultFrontend)?.appId;
  }

  const loadTenants = async () => {
    tenantLoading.value = true;
    try {
      tenants.value = (await listTenants()) || [];
    } catch {
      tenants.value = [];
    } finally {
      tenantLoading.value = false;
    }
  };

  const loadRegistry = async () => {
    registryLoading.value = true;
    try {
      registry.value = (await getInteractionFrontendRegistry()) || [];
      applyDefaultFrontend();
    } catch {
      registry.value = [];
    } finally {
      registryLoading.value = false;
    }
  };

  const loadBinding = async () => {
    const tenantId = binding.value.tenantId?.trim();
    if (!tenantId) {
      // 清空选择时回到未加载状态，避免残留上一个租户的绑定字段。
      binding.value = { tenantId: binding.value.tenantId, frontendAppIds: binding.value.frontendAppIds };
      return;
    }

    detailLoading.value = true;
    try {
      const detail = await getTenantInteractionFrontendDetail(tenantId);
      // 弹框回填要求替换为浅拷贝，避免复用旧对象导致下次回显残留。
      binding.value = {
        ...detail,
        tenantId: detail.tenantId || tenantId,
        frontendAppIds: [...(detail.frontendAppIds || [])],
      };
      applyDefaultFrontend();
    } catch {
      // 请求层已展示后端错误，例如租户不存在。
    } finally {
      detailLoading.value = false;
    }
  };

  const openBinding = () => {
    bindingVisible.value = true;
  };

  const closeBinding = () => {
    bindingVisible.value = false;
    bindingFormRef.value?.clearValidate();
  };

  const save = async () => {
    if (!bindingFormRef.value) {
      return;
    }
    try {
      await bindingFormRef.value.validate();
    } catch {
      return;
    }

    saving.value = true;
    try {
      await saveTenantInteractionFrontend({
        tenantId: (binding.value.tenantId || '').trim(),
        frontendAppId: binding.value.frontendAppId!,
        status: binding.value.status!,
        version: binding.value.version,
      });
      Message.success(hasBinding.value ? '绑定已更新' : '绑定已创建');
      await loadBinding();
      closeBinding();
    } catch {
      // 请求层已展示乐观锁冲突等业务错误。
    } finally {
      saving.value = false;
    }
  };

  onMounted(() => {
    loadTenants();
    loadRegistry();
  });
</script>

<style scoped lang="less">
  .tenant-interaction-frontend-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .page-alert {
    margin-bottom: 0;
  }

  .panel {
  }

  .binding-form {
    margin-top: 8px;
  }

  .tenant-select {
    width: 320px;
  }
</style>
