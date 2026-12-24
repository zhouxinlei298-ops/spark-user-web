<template>
  <div class="oss-storage-page">
    <SpAlert type="info" show-icon title="平台 OSS 配置按用途隔离。停止新写与禁止历史读取独立控制；发布状态按分发目标独立确认。" />

    <SpATabs v-model:active-key="activeTab" :items="ossTabs">
      <template #contentRender="{ item }">
        <div v-if="item.key === 'config'" class="tab-panel">
          <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleQueryEvent" />

          <SpTable
            v-model:page-param="pageParam"
            :scrollbar="true"
            :data="records"
            :loading="Boolean(loading)"
            pagination
            :total="pageTotal"
            :config="tableConfig"
            @event="handleTableEvent"
          >
            <template #purpose="{ record }">
              <SpATag color="blue">{{ purposeLabel(record.purpose) }}</SpATag>
            </template>
            <template #clientType="{ record }">
              {{ optionLabel(dictionary.clientType, record.clientType) }}
            </template>
            <template #access="{ record }">
              <SpASpace :size="4" wrap>
                <SpATag :color="record.writeEnabled ? 'success' : 'default'">
                  {{ record.writeEnabled ? '允许新写' : '停止新写' }}
                </SpATag>
                <SpATag :color="record.readEnabled ? 'processing' : 'error'">
                  {{ record.readEnabled ? '允许读取' : '禁止读取' }}
                </SpATag>
              </SpASpace>
            </template>
            <template #operation="{ record }">
              <SpASpace :size="4">
                <SpAButton type="text" size="small" @click="editData(record as any)">编辑</SpAButton>
                <SpAButton type="text" size="small" @click="openBucketCheck(record as any)">桶检查</SpAButton>
                <SpAPopconfirm title="确定删除此未引用配置？" @confirm="deleteData(record as any)">
                  <SpAButton type="text" danger size="small">删除</SpAButton>
                </SpAPopconfirm>
              </SpASpace>
            </template>
          </SpTable>
        </div>

        <div v-else-if="item.key === 'binding'" class="tab-panel">
          <div class="table-toolbar">
            <span class="toolbar-description">
              先在配置分发目标中挂载存储配置，再新增用途绑定。绑定决定消费服务在指定作用域内使用哪个固定配置。
            </span>
            <SpAButton type="primary" @click="editBinding()">新增绑定</SpAButton>
          </div>
          <SpATable
            :data-source="bindings"
            :columns="bindingColumns"
            :loading="Boolean(loading)"
            :pagination="{ current: bindingPage.current, pageSize: bindingPage.size, total: bindingTotal, showSizeChanger: true }"
            :scroll="{ x: 900 }"
            row-key="id"
            size="small"
            @change="onBindingPageChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'enabled'">
                <SpATag :color="record.enabled ? 'success' : 'default'">{{ record.enabled ? '启用' : '停用' }}</SpATag>
              </template>
              <template v-else-if="column.key === 'purpose'">
                {{ optionLabel(dictionary.purpose, record.purpose) }}
              </template>
              <template v-else-if="column.key === 'operation'">
                <SpASpace :size="4">
                  <SpAButton type="text" size="small" @click="editBinding(record as any)">编辑</SpAButton>
                  <SpAPopconfirm
                    v-if="!record.enabled"
                    title="确定删除此已停用绑定？删除后将入队发布任务收殓快照。"
                    @confirm="removeBinding(record as any)"
                  >
                    <SpAButton type="text" danger size="small">删除</SpAButton>
                  </SpAPopconfirm>
                </SpASpace>
              </template>
            </template>
          </SpATable>
        </div>

        <div v-else class="tab-panel">
          <div class="table-toolbar">
            <span class="toolbar-description">每个目标保存一份完整授权快照，版本与发布状态独立维护。</span>
            <SpASpace wrap>
              <SpAButton :loading="Boolean(loading)" @click="fetchAuxiliaryData">刷新状态</SpAButton>
              <SpAButton
                v-if="hasEnabledTarget"
                type="primary"
                :loading="Boolean(saving)"
                :disabled="hasInFlightPublication"
                :title="hasInFlightPublication ? '有发布任务在途，请稍后再试' : ''"
                @click="publishNacos"
              >
                重新发布
              </SpAButton>
              <SpAButton @click="editTarget()">新增目标</SpAButton>
            </SpASpace>
          </div>
          <SpATable
            :data-source="targets"
            :columns="targetColumns"
            :loading="Boolean(loading)"
            :pagination="{ pageSize: 10 }"
            :scroll="{ x: 1200 }"
            :row-key="(record: any) => record.definition.id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'identity'"> {{ record.definition.name }} · {{ record.definition.serviceCode }} </template>
              <template v-else-if="column.key === 'destination'">
                {{ record.definition.namespaceId || '公共命名空间' }} / {{ record.definition.groupName }} /
                {{ record.definition.dataId }}
              </template>
              <template v-else-if="column.key === 'scope'">
                {{ record.definition.tenantScope === 'ALL' ? '全部租户' : record.definition.tenantIds.join('，') }} ·
                {{ record.definition.configIds.length }} 个配置
              </template>
              <template v-else-if="column.key === 'status'">
                <SpASpace :size="4" wrap>
                  <SpATag :color="record.definition.enabled ? 'success' : 'default'">
                    {{ record.definition.enabled ? '启用' : '停用' }}
                  </SpATag>
                  <SpATag color="processing">{{ record.publication.status }}</SpATag>
                  <span class="publication-version">
                    确认 {{ record.publication.publishedVersion }} / 数据库 {{ record.publication.databaseVersion }}
                  </span>
                </SpASpace>
              </template>
              <template v-else-if="column.key === 'operation'">
                <SpAButton type="text" size="small" @click="editTarget(record.definition)">编辑</SpAButton>
                <SpAButton type="text" size="small" @click="bootTarget(record.definition)">初始化远端</SpAButton>
                <SpAButton type="text" size="small" danger @click="removeTarget(record.definition)">删除</SpAButton>
              </template>
            </template>
          </SpATable>
        </div>
      </template>
    </SpATabs>

    <CreateOssStorage :open="editVisible" :data="editParam" :dictionary="dictionary" @event="handleEditEvent" />
    <OssPurposeBindingModal
      :open="bindingVisible"
      :data="bindingParam"
      :configs="records"
      :services="options.services"
      :dictionary="dictionary"
      @event="handleBindingEvent"
    />
    <OssPublicationTargetModal
      :open="targetVisible"
      :data="targetParam"
      :options="options"
      :configs="records"
      :dictionary="dictionary"
      @event="handleTargetEvent"
    />
    <OssBucketCheckModal :open="bucketVisible" :config="bucketParam" @event="handleBucketEvent" />
    <MfaVerifyModal
      :flow="mfa.flow"
      @verify="mfa.handleVerify"
      @webauthn-verify="mfa.handleWebAuthnVerify"
      @cancel="mfa.handleCancel"
      @resend="mfa.handleResend"
      @method-change="mfa.handleMethodChange"
      @bound="mfa.handleBound"
      @expired-retry="mfa.handleExpiredRetry"
      @failed-retry="mfa.handleFailedRetry"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/platform-oss-storage.json';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import { EMPTY_OSS_DICTIONARY_OPTIONS, listOssDictionaryOptions, optionLabel, type OssDictionaryOptions } from '@/api/oss-dictionary';
  import {
    bootstrapTarget as bootstrapOssTarget,
    deleteBinding,
    deleteById,
    deleteTarget as removeOssTarget,
    pageBindings,
    listTargets,
    page,
    refreshNacos as refreshOssNacos,
    targetOptions,
    type OssBinding,
    type OssPurpose,
    type OssPublicationTarget,
    type OssStorageConfig,
    type OssStorageConfigQuery,
    type OssTargetOptions,
    type OssTargetStatus,
  } from '@/api/oss-storage';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import CreateOssStorage from './module/CreateOssStorage.vue';
  import OssPurposeBindingModal from './module/OssPurposeBindingModal.vue';
  import OssPublicationTargetModal from './module/OssPublicationTargetModal.vue';
  import OssBucketCheckModal from './module/OssBucketCheckModal.vue';

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const { loading, setLoading } = useLoading(true);
  const activeTab = ref<'config' | 'binding' | 'target'>('config');
  const ossTabs = [
    { key: 'config', label: '文件存储配置' },
    { key: 'target', label: '配置分发目标' },
    { key: 'binding', label: '用途绑定' },
  ];
  const saving = ref(false);
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const queryParam = ref<OssStorageConfigQuery>({});
  const records = ref<OssStorageConfig[]>([]);
  const bindings = ref<OssBinding[]>([]);
  const bindingPage = ref<PageParam>({ current: 1, size: 10 });
  const bindingTotal = ref(0);
  const targets = ref<OssTargetStatus[]>([]);
  // 存在启用目标才显示「重新发布」；有在途发布任务（PENDING/PUBLISHING）时禁用，避免重复入队。
  const hasEnabledTarget = computed(() => targets.value.some((item) => item.definition.enabled));
  const hasInFlightPublication = computed(() =>
    targets.value.some(
      (item) => item.publication.status === 'PENDING' || item.publication.status === 'PUBLISHING',
    ),
  );
  const options = ref<OssTargetOptions>({ namespaces: [], groups: [], services: [], tenants: [] });
  const dictionary = ref<OssDictionaryOptions>(EMPTY_OSS_DICTIONARY_OPTIONS);
  const editVisible = ref(false);
  const editParam = ref<any>({});
  const bindingVisible = ref(false);
  const bindingParam = ref<OssBinding | null>(null);
  const targetVisible = ref(false);
  const targetParam = ref<OssPublicationTarget | null>(null);
  const bucketVisible = ref(false);
  const bucketParam = ref<OssStorageConfig | null>(null);

  const bindingColumns = [
    { title: '消费服务', dataIndex: 'serviceCode', key: 'serviceCode' },
    { title: '作用域', dataIndex: 'scopeType', key: 'scopeType', width: 100 },
    { title: '作用域标识', dataIndex: 'scopeId', key: 'scopeId', width: 160 },
    { title: '用途', dataIndex: 'purpose', key: 'purpose', width: 150 },
    { title: '状态', key: 'enabled', width: 90 },
    { title: '操作', key: 'operation', width: 130 },
  ] as any[];

  const targetColumns = [
    { title: '目标', key: 'identity', width: 220 },
    { title: 'Nacos 目标', key: 'destination', width: 300 },
    { title: '租户与配置', key: 'scope', width: 240 },
    { title: '发布状态', key: 'status', width: 240 },
    { title: '操作', key: 'operation', width: 210 },
  ] as any[];

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await page(pageParam.value, queryParam.value);
      records.value = pageData?.records || [];
      pageTotal.value = Number.parseInt(pageData?.total || '0', 10);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxiliaryData = async () => {
    setLoading(true);
    try {
      const [bindingRows, targetRows, targetOptionsResult, dictionaryOptions] = await Promise.all([
        pageBindings(bindingPage.value),
        listTargets(),
        targetOptions(),
        listOssDictionaryOptions(),
      ]);
      bindings.value = bindingRows?.records || [];
      bindingTotal.value = Number(bindingRows?.total || 0);
      targets.value = targetRows || [];
      options.value = targetOptionsResult || options.value;
      dictionary.value = dictionaryOptions || dictionary.value;
    } finally {
      setLoading(false);
    }
  };

  const onBindingPageChange = async (pagination: { current?: number; pageSize?: number }) => {
    const size = pagination.pageSize || 10;
    bindingPage.value = { current: size === bindingPage.value.size ? pagination.current || 1 : 1, size };
    setLoading(true);
    try {
      const result = await pageBindings(bindingPage.value);
      bindings.value = result.records || [];
      bindingTotal.value = Number(result.total || 0);
    } finally {
      setLoading(false);
    }
  };

  const fetchAll = async () => {
    await Promise.all([fetchData(), fetchAuxiliaryData()]);
  };

  const search = () => {
    pageParam.value.current = 1;
    fetchData();
  };

  const editData = (row: OssStorageConfig) => {
    editParam.value = { ...row };
    editVisible.value = true;
  };

  const editBinding = (row?: OssBinding) => {
    bindingParam.value = row ? { ...row } : null;
    bindingVisible.value = true;
  };

  const editTarget = (row?: OssPublicationTarget) => {
    targetParam.value = row ? { ...row } : null;
    targetVisible.value = true;
  };

  const bootTarget = async (row: OssPublicationTarget) => {
    saving.value = true;
    try {
      await bootstrapOssTarget(row.id);
      Message.success('远端初始化完成，发布任务将按幂等确认收敛');
      await fetchAuxiliaryData();
    } finally {
      saving.value = false;
    }
  };

  const removeTarget = async (row: OssPublicationTarget) => {
    await removeOssTarget(row.id, row.version);
    Message.success('目标已删除；远端文档保留至自然失效');
    await fetchAuxiliaryData();
  };

  const removeBinding = async (row: OssBinding) => {
    const receipt = await deleteBinding(row.id, row.version);
    Message.success(receipt?.targets?.length ? '绑定已删除，发布任务已入队' : '绑定已删除');
    await fetchAuxiliaryData();
  };

  const openBucketCheck = (row: OssStorageConfig) => {
    bucketParam.value = { ...row };
    bucketVisible.value = true;
  };

  const mfa = useMfaAction();
  const deleteData = async (row: OssStorageConfig) => {
    // 051 M2：OSS 存储配置删除（purpose 绑定能力失效）需步进验证。
    const receipt = await mfa.runWithMfa<Awaited<ReturnType<typeof deleteById>>>({
      scene: SENSITIVE_OPERATION_SCENES.OSS_STORAGE_CONFIG_DELETE,
      operationReference: String(row.id),
      params: { id: String(row.id) },
      action: () => deleteById(row.id),
      onConflict: () => {
        fetchAll();
      },
    });
    if (receipt === undefined) {
      // 弹窗取消/步进失败：不执行成功分支。
      return;
    }
    Message.success(receipt?.targets?.length ? '删除成功，发布任务已入队' : '删除成功');
    await fetchAll();
  };

  const publishNacos = async () => {
    saving.value = true;
    try {
      const receipt = await refreshOssNacos();
      Message.success(receipt?.targets?.length ? `已提交 ${receipt.targets.length} 个发布任务` : '当前没有启用的分发目标');
      await fetchAuxiliaryData();
    } finally {
      saving.value = false;
    }
  };

  const handleQueryEvent = useEventHandle({ search });
  const handleTableEvent = useEventHandle({ add: editData, edit: editData, success: fetchAll, search: fetchData });
  const handleEditEvent = useEventHandle({
    close: () => {
      editVisible.value = false;
    },
    success: fetchAll,
  });
  const handleBindingEvent = useEventHandle({
    close: () => {
      bindingVisible.value = false;
    },
    success: fetchAuxiliaryData,
  });
  const handleTargetEvent = useEventHandle({
    close: () => {
      targetVisible.value = false;
    },
    success: fetchAuxiliaryData,
  });
  const handleBucketEvent = useEventHandle({
    close: () => {
      bucketVisible.value = false;
    },
  });

  function purposeLabel(value: OssPurpose) {
    return optionLabel(dictionary.value.purpose, value);
  }

  onMounted(fetchAll);
</script>

<style scoped lang="less">
  .oss-storage-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .tab-panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 12px;
  }

  .table-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .toolbar-description {
    color: var(--sp-color-text-secondary);
  }

  .publication-version {
    color: var(--sp-color-text-secondary);
  }
</style>
