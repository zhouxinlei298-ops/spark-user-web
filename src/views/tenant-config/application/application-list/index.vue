<template>
  <div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :data="tableData"
      :loading="Boolean(loading)"
      pagination
      :total="pageTotal"
      :config="tableConfig"
      @event="handleTableEvent"
    />
    <create-application :open="editFormVisible" :data="createApplicationParam" @event="handleEvent" />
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
  import jsonConfig from '@/pageconfig/application.json';
  import { PageParam } from '@/types/global';
  import { TableRecord, FormRecord } from '@/types';
  import { MANAGEMENT_CLIENT_APP_ID, deleteById, downloadSecretFile, page } from '@/api/application';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import CreateApplication from './module/CreateApplication.vue';

  defineComponent({ CreateApplication });
  const router = useRouter();
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建角色');
  const editFormVisible = ref(false);
  const createApplicationParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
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
    editFormTitle.value = '新建应用';
    editFormVisible.value = true;
  };
  const mfa = useMfaAction();
  const deleteData = async (row: any) => {
    // 051 M2：应用删除（级联清除 client/密钥/scope 授权）需步进验证；引用用 appId（守卫侧以实体回查）。
    const result = await mfa.runWithMfa<boolean>({
      scene: SENSITIVE_OPERATION_SCENES.APPLICATION_DELETE,
      operationReference: String(row.appId ?? row.id),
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
    router.push({ name: 'ApplicationDetail', params: { appId: row.appId } });
  };
  // 列表操作列的「下载密钥」（ADR-0018）：与详情页头部同一接口，下载的是当前有效客户端密钥。
  // 判定与详情页头部入口同源——只有服务端应用拥有客户端密钥；能否真的下载由服务端校验，
  // 被拒绝时请求层会弹出具体原因（如存量密钥已脱节需先轮换），这里只兜底网络异常。
  const downloadingSecretAppIds = ref<string[]>([]);
  const downloadSecret = async (row: any) => {
    const appId = String(row?.appId ?? '');
    if (!appId || downloadingSecretAppIds.value.includes(appId)) {
      return;
    }
    if (String(row?.appType || '').toLowerCase() !== 'server') {
      Message.warning('仅服务端应用拥有客户端密钥');
      return;
    }
    // 内置客户端 master 的密钥由部署配置管理，服务端会拒绝签发下载，这里同步拦截。
    if (appId === MANAGEMENT_CLIENT_APP_ID) {
      Message.warning('内置客户端密钥由部署配置管理，不支持在此下载');
      return;
    }
    downloadingSecretAppIds.value.push(appId);
    try {
      await downloadSecretFile(appId);
    } catch {
      Message.error('密钥文件下载失败，请重试');
    } finally {
      downloadingSecretAppIds.value = downloadingSecretAppIds.value.filter((id) => id !== appId);
    }
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    if (editFormVisible.value) {
      editFormVisible.value = false;
    }
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search,
    close: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    downloadSecret,
    search: fetchData,
    close: closeModal,
  });
</script>
