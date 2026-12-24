<template>
  <div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <SpTable
      v-model:page-param="pageParam"
      :data="tableData"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    />
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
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
  import { ref, onMounted } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById, enterpriseCache } from '@/api/enterprise';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/enterprise.json';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建企业');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();
  const addData = () => {
    editFormTitle.value = '新建企业';
    editFormVisible.value = true;
  };
  const mfa = useMfaAction();
  const deleteData = async (row: any) => {
    // 051 M2：企业删除（含数据保护清理）需步进验证。
    const result = await mfa.runWithMfa<boolean>({
      scene: SENSITIVE_OPERATION_SCENES.ENTERPRISE_DELETE,
      operationReference: String(row.id),
      params: { id: String(row.id) },
      action: () => deleteById({ id: row.id }),
      onConflict: () => {
        fetchData();
      },
    });
    if (result) {
      Message.success('删除成功');
      await fetchData();
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改企业';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const refreshEnterpriseCache = async () => {
    const data = await enterpriseCache();
    if (data) {
      Message.success('刷新缓存成功');
      await fetchData();
    } else {
      Message.error({
        content: '刷新缓存失败',
        duration: 2,
      });
    }
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search,
    refreshEnterpriseCache,
    success: search,
    afterClose: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search: fetchData,
    refreshEnterpriseCache,
    success: search,
    afterClose: closeModal,
  });
</script>
