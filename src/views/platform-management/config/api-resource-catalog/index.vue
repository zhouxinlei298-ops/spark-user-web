<template>
  <section class="api-resource-catalog">
    <div class="page-heading">
      <div>
        <SpATypographyText>
          全局唯一的资源 URI 目录：TENANT 租户私有、PLATFORM 平台共享。应用可绑定的 resource 与运行期准入集合永远同源。
        </SpATypographyText>
      </div>
      <SpAButton type="primary" @click="openCreate">
        <template #icon><SpIcon name="icon-plus" /></template>
        登记资源
      </SpAButton>
    </div>

    <SpQueryForm v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

    <SpATable
      :data-source="records"
      :loading="Boolean(loading)"
      :pagination="pagination"
      :columns="columns"
      row-key="resourceIndicator"
      @change="changePage"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'resourceScope'">
          <SpATag :color="record.resourceScope === 'PLATFORM' ? 'blue' : 'orange'">
            {{ record.resourceScope === 'PLATFORM' ? '平台共享' : '租户私有' }}
          </SpATag>
        </template>
        <template v-if="column.key === 'defaultAudience'">
          {{ record.defaultAudience || '-' }}
        </template>
        <template v-if="column.key === 'enabled'">
          <SpAPopconfirm
            :title="record.enabled ? '停用后该资源立即退出所有应用的运行期准入集合，是否继续？' : '确认启用该资源？'"
            @confirm="toggleStatus(record)"
          >
            <SpASwitch :checked="record.enabled" checked-children="启用" un-checked-children="停用" />
          </SpAPopconfirm>
        </template>
        <template v-if="column.key === 'actions'">
          <SpAButton size="small" type="primary" @click="openEdit(record)">编辑</SpAButton>
        </template>
      </template>
    </SpATable>

    <SpADrawer :open="drawerVisible" :title="drawerTitle" :size="'640px'" destroy-on-hidden @close="closeDrawer">
      <SpAForm ref="formRef" :model="formData" layout="vertical">
        <SpAFormItem
          name="resourceIndicator"
          label="资源身份标识"
          :rules="[
            { required: true, message: '请输入资源身份标识' },
            { pattern: /^https?:\/\/\S+$/, message: '必须是 http(s) 绝对 URI，且不含空白字符' },
            { pattern: /^[^#]+$/, message: '不能包含 #（fragment 会破坏受众标识稳定性）' },
            { validator: noTrailingSlash },
          ]"
        >
          <SpAInput
            v-model:value="formData.resourceIndicator"
            :disabled="editing"
            allow-clear
            placeholder="https://api.example.com/orders"
          />
          <template #extra>
            这是<b>资源身份标识，不是部署地址</b>：无需可访问，一个逻辑 API 在 dev / test / prod
            共用同一标识，换部署、换端口、换内网地址都不变。
            命名：https://api.&lt;组织域名&gt;/&lt;服务名&gt;（服务层级，不带环境、端口、端点路径）， 全小写、无尾斜杠、无 #。
            取值须与目标系统校验 aud 的字符串一致；不一致时登记逻辑名，并在应用绑定的 audience 中映射其认可的串。
            全局唯一；服务端做规范化，登记后不可修改。平台配置域名后缀白名单后，仅白名单域可登记。
          </template>
        </SpAFormItem>
        <SpAFormItem name="displayName" label="展示名" :rules="[{ required: true, message: '请输入展示名' }]">
          <SpAInput v-model:value="formData.displayName" allow-clear placeholder="订单服务" />
          <template #extra>必填；目录行必须可辨识，便于绑定方核对。</template>
        </SpAFormItem>
        <SpAFormItem name="resourceType" label="资源类型">
          <SpAInput v-model:value="formData.resourceType" allow-clear placeholder="如 REST / GraphQL" />
        </SpAFormItem>
        <SpAFormItem name="resourceScope" label="资源范围" :rules="[{ required: true, message: '请选择资源范围' }]">
          <SpASelect v-model:value="formData.resourceScope" :options="scopeOptions" placeholder="请选择资源范围" />
          <template #extra>PLATFORM 为平台共享目录；TENANT 仅当前租户可见。</template>
        </SpAFormItem>
        <SpAFormItem name="defaultAudience" label="默认受众建议">
          <SpAInput v-model:value="formData.defaultAudience" allow-clear placeholder="https://orders.example.com" />
          <template #extra>仅作为管理面绑定时的建议值，不作为运行期隐式回退。</template>
        </SpAFormItem>
        <SpAFormItem name="enabled">
          <SpASwitch v-model:checked="formData.enabled" />
          <span class="inline-label">启用（停用后失败关闭）</span>
        </SpAFormItem>
      </SpAForm>
      <template #footer>
        <SpASpace>
          <SpAButton @click="closeDrawer">取消</SpAButton>
          <SpAButton type="primary" :loading="saving" @click="submit">保存</SpAButton>
        </SpASpace>
      </template>
    </SpADrawer>
  </section>
</template>

<script setup lang="ts">
  import { computed, reactive, ref } from 'vue';
  import type { FormRecord } from '@sparkzxl/shared-types';
  import { message as Message } from 'antdv-next';
  import { pageResource, saveResource, updateResourceStatus, type ApiResourceView } from '@/api/resource-catalog';
  import { booleanSelectOptions, toOptionalBoolean, type SelectBooleanValue } from '@/utils/select-boolean';

  const scopeOptions = [
    { label: '平台共享（PLATFORM）', value: 'PLATFORM' },
    { label: '租户私有（TENANT）', value: 'TENANT' },
  ];
  const enabledOptions = booleanSelectOptions('启用', '停用');

  const columns = [
    { title: '资源 URI', dataIndex: 'resourceIndicator', key: 'resourceIndicator', ellipsis: true },
    { title: '展示名', dataIndex: 'displayName', key: 'displayName', width: 140 },
    { title: '类型', dataIndex: 'resourceType', key: 'resourceType', width: 100 },
    { title: '范围', key: 'resourceScope', width: 110 },
    { title: '默认受众建议', key: 'defaultAudience', ellipsis: true },
    { title: '启用', key: 'enabled', width: 90 },
    { title: '版本', dataIndex: 'version', key: 'version', width: 80 },
    { title: '操作', key: 'actions', width: 90 },
  ] as any[];

  // 尾斜杠会构成另一个身份标识（路径不归并），前端即时拦截
  const noTrailingSlash = (_rule: unknown, value: string | undefined) =>
    !value || !String(value).endsWith('/') ? Promise.resolve() : Promise.reject(new Error('不要以 / 结尾：尾斜杠会构成另一个身份标识'));

  const loading = ref(false);
  const saving = ref(false);
  const records = ref<ApiResourceView[]>([]);
  const page = ref({ current: 1, pageSize: 10, total: 0 });
  const queryParam = ref<{ resourceScope?: string; enabled?: SelectBooleanValue; keyword?: string }>({});
  const queryFormConfig = {
    fieldList: [
      { fieldCode: 'resourceScope', fieldName: '资源范围', fieldType: 'select', datasource: { type: 'local', data: scopeOptions } },
      { fieldCode: 'keyword', fieldName: '资源 URI', fieldType: 'text', description: '资源 URI 关键字' },
      { fieldCode: 'enabled', fieldName: '状态', fieldType: 'select', datasource: { type: 'local', data: enabledOptions } },
    ],
    buttonList: [
      { method: 'search', label: '查询', eventType: 'query', intent: 'primary', icon: 'search' },
      { method: 'reset', label: '重置', eventType: 'reset', icon: 'refresh' },
    ],
  } as unknown as FormRecord;
  const pagination = computed(() => ({ ...page.value, showTotal: (total: number) => `共 ${total} 条` }));

  const drawerVisible = ref(false);
  const editing = ref(false);
  const editingVersion = ref<number>();
  const formRef = ref();
  const formData = reactive<{
    resourceIndicator?: string;
    displayName?: string;
    resourceType?: string;
    resourceScope?: string;
    defaultAudience?: string;
    enabled: boolean;
  }>({ enabled: true });
  const drawerTitle = computed(() => (editing.value ? '编辑资源' : '登记资源'));

  const load = async () => {
    loading.value = true;
    try {
      const result = await pageResource(page.value.current, page.value.pageSize, {
        resourceScope: queryParam.value.resourceScope,
        enabled: toOptionalBoolean(queryParam.value.enabled),
        keyword: queryParam.value.keyword?.trim() || undefined,
      });
      records.value = result.records || [];
      page.value.total = Number(result.total || 0);
    } finally {
      loading.value = false;
    }
  };

  const changePage = (pager: any) => {
    page.value.current = pager?.current || 1;
    load();
  };
  const handleQueryEvent = () => {
    page.value.current = 1;
    load();
  };

  const openCreate = () => {
    editing.value = false;
    editingVersion.value = undefined;
    Object.assign(formData, {
      resourceIndicator: undefined,
      displayName: undefined,
      resourceType: undefined,
      resourceScope: 'TENANT',
      defaultAudience: undefined,
      enabled: true,
    });
    drawerVisible.value = true;
  };

  const openEdit = (record: ApiResourceView) => {
    editing.value = true;
    editingVersion.value = record.version;
    Object.assign(formData, {
      resourceIndicator: record.resourceIndicator,
      displayName: record.displayName,
      resourceType: record.resourceType,
      resourceScope: record.resourceScope,
      defaultAudience: record.defaultAudience,
      enabled: record.enabled !== false,
    });
    drawerVisible.value = true;
  };

  const closeDrawer = () => {
    drawerVisible.value = false;
    formRef.value?.clearValidate?.();
  };

  const submit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    saving.value = true;
    try {
      const normalized = await saveResource({
        resourceIndicator: (formData.resourceIndicator as string).trim(),
        displayName: formData.displayName?.trim() || undefined,
        resourceType: formData.resourceType?.trim() || undefined,
        resourceScope: formData.resourceScope,
        defaultAudience: formData.defaultAudience?.trim() || undefined,
        enabled: formData.enabled,
        expectedVersion: editing.value ? editingVersion.value : undefined,
      });
      Message.success(`资源已保存：${normalized}`);
      drawerVisible.value = false;
      await load();
    } catch (error) {
      // 服务端登记校验（域名白名单/平台维护权等）失败时给出可读反馈，抽屉保留已填内容
      Message.error((error as { message?: string })?.message || '资源保存失败');
    } finally {
      saving.value = false;
    }
  };

  const toggleStatus = async (record: ApiResourceView) => {
    await updateResourceStatus({
      resourceIndicator: record.resourceIndicator,
      enabled: !record.enabled,
      expectedVersion: record.version,
    });
    Message.success(record.enabled ? '资源已停用' : '资源已启用');
    await load();
  };

  load();
</script>

<style scoped lang="less">
  .api-resource-catalog {
    padding: 16px;
  }
  .page-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
  }
  .page-heading h3 {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 500;
  }
  .inline-label {
    margin-left: 8px;
  }
</style>
