<template>
  <div class="passkey-rp-config">
    <SpAlert
      type="info"
      show-icon
      class="page-alert"
      title="Passkey 的 RP 配置以数据库为唯一来源，每个租户一行；平台管理员维护、租户只读。可选 RP ID 与 origin
      由服务端从部署可信域派生，页面只能在这些候选中选择。租户已有生效 Passkey 凭据时禁止修改 RP ID。"
    />

    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleEvent" />
    <div class="passkey-rp-table">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="records"
        :loading="Boolean(loading)"
        :total="total"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #enabled="{ record }">
          <SpATag :color="record.enabled ? 'success' : 'default'">{{ record.enabled ? '已启用' : '未启用' }}</SpATag>
        </template>
        <template #rpId="{ record }">{{ record.rpId || '—' }}</template>
        <template #origins="{ record }">
          <SpASpace v-if="record.origins?.length" wrap>
            <SpATag v-for="origin in record.origins" :key="origin">{{ origin }}</SpATag>
          </SpASpace>
          <span v-else>—</span>
        </template>
      </SpTable>
    </div>

    <SpAModal v-model:open="editVisible" title="维护 Passkey RP 配置" :width="600" :confirm-loading="saving" @ok="save">
      <SpAForm :model="form" layout="vertical">
        <SpAFormItem label="租户">
          <SpAInput :value="`${form.tenantName || ''}（${form.tenantId}）`" disabled />
        </SpAFormItem>
        <SpAFormItem label="启用 Passkey">
          <SpASwitch v-model:checked="form.enabled" checked-children="启用" un-checked-children="关闭" />
          <template #extra>登录方式还需包含 passkey，本配置启用后 Passkey 才可用。</template>
        </SpAFormItem>
        <SpAFormItem label="RP ID">
          <SpASelect v-model:value="form.rpId" :disabled="form.rpIdLocked" placeholder="请选择" :options="rpIdOptions" />
          <template #extra>
            {{
              form.rpIdLocked
                ? '该租户已有生效的 Passkey 凭据，RP ID 已锁定；如需修改请先撤销全部凭据。'
                : '可选值来自部署可信域，不接受自由输入。'
            }}
          </template>
        </SpAFormItem>
        <SpAFormItem label="Origins" required>
          <SpACheckboxGroup v-model:value="form.origins" :options="originOptions" />
          <template #extra>至少选择一个精确 origin；当前值不在候选内时会标记为不符合可信域。</template>
        </SpAFormItem>
      </SpAForm>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    getTenantPasskeyRpConfig,
    pageTenantPasskeyRpConfig,
    saveTenantPasskeyRpConfig,
    type TenantPasskeyRpConfigQuery,
    type TenantPasskeyRpConfigView,
  } from '@/api/passkey-rp-config';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/passkey-rp-config.json';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  const loading = ref(false);
  const saving = ref(false);
  const records = ref<TenantPasskeyRpConfigView[]>([]);
  const total = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryParam = ref<TenantPasskeyRpConfigQuery>({});

  function emptyForm(): TenantPasskeyRpConfigView {
    return {
      tenantId: '',
      tenantName: '',
      enabled: false,
      rpId: undefined,
      origins: [],
      version: undefined,
      rpIdLocked: false,
      allowedRpIds: [],
      allowedOrigins: [],
    };
  }

  const editVisible = ref(false);
  const form = ref<TenantPasskeyRpConfigView>(emptyForm());
  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const rpIdOptions = computed(() => form.value.allowedRpIds.map((item) => ({ value: item, label: item })));

  const originOptions = computed(() => form.value.allowedOrigins.map((value) => ({ label: value, value })));

  const fetchData = async () => {
    loading.value = true;
    try {
      const result = await pageTenantPasskeyRpConfig(pageParam.value, queryParam.value);
      records.value = result?.records || [];
      total.value = Number(result?.total || 0);
    } catch {
      records.value = [];
      total.value = 0;
    } finally {
      loading.value = false;
    }
  };

  // 查询 / 重置：回到第 1 页再请求（重置时 QueryForm 已重建模型）
  const search = () => {
    pageParam.value.current = 1;
    fetchData();
  };

  const openEdit = async (record: TenantPasskeyRpConfigView) => {
    try {
      const detail = await getTenantPasskeyRpConfig(record.tenantId);
      form.value = { ...detail, origins: [...(detail?.origins || [])] };
      editVisible.value = true;
    } catch {
      // 请求拦截器负责展示错误
    }
  };

  const save = async () => {
    if (!form.value.rpId) {
      Message.warning('请选择 RP ID');
      return;
    }
    if (!form.value.origins.length) {
      Message.warning('至少选择一个 origin');
      return;
    }
    saving.value = true;
    try {
      await saveTenantPasskeyRpConfig({
        tenantId: form.value.tenantId,
        enabled: form.value.enabled,
        rpId: form.value.rpId,
        origins: form.value.origins,
        version: form.value.version,
      });
      Message.success('保存成功');
      editVisible.value = false;
      await fetchData();
    } catch {
      // 请求拦截器负责展示错误（含 RP ID 保护与可信域校验的 400 文案）
    } finally {
      saving.value = false;
    }
  };

  const handleEvent = useEventHandle({ search });

  // PTable 分页与刷新走纯查询（保留当前页）
  const handleTableEvent = useEventHandle({
    search: fetchData,
    edit: (record: TenantPasskeyRpConfigView) => openEdit(record),
  });

  onMounted(fetchData);
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，alert/查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .passkey-rp-config {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;

    // SpQueryForm 是 Fragment 根（div.query-form + Divider），class 不透传，用限定直接子代声明固定区。
    > :deep(.query-form) {
      flex: 0 0 auto;
      min-width: 0;
    }
  }

  .page-alert {
    flex: 0 0 auto;
    min-width: 0;
    margin-bottom: 12px;
  }

  .passkey-rp-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 矮视口下容器量测会回退窗口公式，保留宿主滚动入口兜底，分页器不越过卡片底边。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }
</style>
