<template>
  <SpAlert
    class="step-alert"
    type="info"
    show-icon
    title="模板应用行已预置；可新增更多应用（类型不可重复），类型与应用管理模块一致。首页不会自动登记为回调。"
  />
  <div class="application-toolbar">
    <SpAButton color="primary" variant="solid" @click="openCreate">新增应用</SpAButton>
  </div>
  <SpATable
    class="step-table"
    :data-source="form.applications"
    :columns="applicationColumns"
    :pagination="false"
    size="small"
    :row-key="applicationRowKey"
  >
    <template #bodyCell="{ column, record }">
      <template v-if="column.dataIndex === 'appType'">{{ appTypeLabel(record.appType) }}</template>
      <template v-else-if="column.dataIndex === 'redirectUri'">{{ firstCallback(record.redirectUri) }}</template>
      <template v-else-if="column.dataIndex === 'logoutRedirectUri'">{{ firstCallback(record.logoutRedirectUri) }}</template>
      <template v-else-if="column.dataIndex === 'action'">
        <SpASpace size="small">
          <SpAButton size="small" @click="openEdit(record)">编辑</SpAButton>
          <SpAButton size="small" danger @click="removeApplication(record)">删除</SpAButton>
        </SpASpace>
      </template>
    </template>
  </SpATable>
  <TenantApplicationFormModal v-model:open="modalOpen" :record="editingRecord" :app-type-options="appTypeOptions" @submit="onSubmit" />
</template>

<script lang="ts" setup>
  import { inject, onMounted, ref } from 'vue';
  import type { SelectOption } from '@sparkzxl/shared-types';
  import { listDictOptionsByDataTypes } from '@/api/dict';
  import type { TenantBootstrapApplication } from '@/api/tenant';
  import type { TenantBootstrapForm } from '../types';
  import TenantApplicationFormModal from './TenantApplicationFormModal.vue';

  const form = inject<TenantBootstrapForm>('tenantBootstrapForm')!;

  const applicationColumns = [
    { title: '类型', dataIndex: 'appType', width: 110 },
    { title: '应用名称', dataIndex: 'appName', width: 140, ellipsis: true },
    { title: '登录回调', dataIndex: 'redirectUri', ellipsis: true },
    { title: '注销回调', dataIndex: 'logoutRedirectUri', ellipsis: true },
    { title: '操作', dataIndex: 'action', width: 120 },
  ];

  const applicationRowKey = (record: TenantBootstrapApplication) => String(form.applications.indexOf(record));

  const firstCallback = (value: string) => {
    const rows = (value || '').split('\n').filter(Boolean);
    if (!rows.length) return '—';
    return rows.length > 1 ? `${rows[0]} 等 ${rows.length} 项` : rows[0];
  };

  // 类型与「应用管理」新建应用模块同源：applicationType 字典
  const appTypeOptions = ref<SelectOption[]>([]);
  onMounted(async () => {
    try {
      const optionMap = await listDictOptionsByDataTypes(['applicationType']);
      appTypeOptions.value = optionMap.applicationType || [];
    } catch {
      appTypeOptions.value = [];
    }
  });
  const appTypeLabel = (value: string) => {
    const hit = appTypeOptions.value.find((option) => option.value === value);
    return hit ? hit.label : value;
  };

  const modalOpen = ref(false);
  const editingRecord = ref<TenantBootstrapApplication>();

  const openCreate = () => {
    editingRecord.value = undefined;
    modalOpen.value = true;
  };
  const openEdit = (record: TenantBootstrapApplication) => {
    editingRecord.value = record;
    modalOpen.value = true;
  };
  const removeApplication = (record: TenantBootstrapApplication) => {
    const index = form.applications.indexOf(record);
    if (index >= 0) form.applications.splice(index, 1);
  };
  const onSubmit = (application: TenantBootstrapApplication) => {
    if (editingRecord.value) {
      const index = form.applications.indexOf(editingRecord.value);
      if (index >= 0) form.applications.splice(index, 1, application);
    } else {
      form.applications.push(application);
    }
  };
</script>

<style scoped>
  .step-alert {
    margin-bottom: 16px;
  }

  .application-toolbar {
    margin-bottom: 12px;
  }

  .step-table {
    margin-bottom: 16px;
  }
</style>
