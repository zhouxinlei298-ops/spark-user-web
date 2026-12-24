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
    <UserEdit :title="editFormTitle" :data="editParam" :open="editFormVisible" @event="handleEvent" />
    <UserViewModal title="用户详情" :data="viewParam" :open="viewFormVisible" @event="handleEvent" />
    <UserResetPassword :data="editParam" :open="resetPasswordFormVisible" @event="handleEvent" />
    <SpAModal
      v-model:open="deleteFormVisible"
      :width="460"
      title="删除用户"
      ok-text="确定"
      cancel-text="取消"
      @ok="handleDeleteBeforeOk"
      @cancel="closeDeleteModal"
    >
      <SpASpace orientation="vertical" style="width: 100%" size="middle">
        <div class="delete-user">
          <div class="delete-user__name">
            用户：
            <SpATag color="blue">{{ currentDeleteUserName }}</SpATag>
          </div>
          <SpARadioGroup v-model:value="deleteMode" class="delete-user__options">
            <SpARadio value="logical">逻辑删除</SpARadio>
            <SpARadio value="physical">物理删除</SpARadio>
          </SpARadioGroup>
        </div>
        <SpAlert v-if="deleteMode === 'physical'" type="warning" title="物理删除会永久移除用户数据，请谨慎操作。" />
      </SpASpace>
    </SpAModal>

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
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById, deletePhysical } from '@/api/user';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/user.json';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import UserEdit from './module/UserEdit.vue';
  import UserViewModal from './module/UserViewModal.vue';
  import UserResetPassword from './module/UserResetPassword.vue';

  defineComponent({ UserEdit });
  const { loading, setLoading } = useLoading(true);
  const mfa = useMfaAction();
  const editFormTitle = ref('新建用户');
  const editFormVisible = ref(false);
  const viewFormVisible = ref(false);
  const viewParam = ref({});
  const resetPasswordFormVisible = ref(false);
  const userBindFormVisible = ref(false);
  const deleteFormVisible = ref(false);
  const deleteMode = ref<'logical' | 'physical'>('logical');
  const deleteParam = ref<any>({});
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const currentDeleteUserName = computed(() => {
    const row = deleteParam.value;
    return row.username || row.name || row.id || '-';
  });
  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();
  const addData = () => {
    editFormTitle.value = '新建用户';
    editFormVisible.value = true;
  };
  const openDeleteModal = (row: any) => {
    deleteParam.value = { ...row };
    deleteMode.value = 'logical';
    deleteFormVisible.value = true;
  };
  const closeDeleteModal = () => {
    deleteFormVisible.value = false;
    deleteParam.value = {};
    deleteMode.value = 'logical';
  };
  const doDeleteData = async (row: any, mode: 'logical' | 'physical') => {
    // runWithMfa 的 Promise 在整条流结束后 resolve；params 与删除请求体同源同值（§4.2）。
    const request = { id: row.id };
    const data = await mfa.runWithMfa<any>({
      scene: mode === 'physical' ? SENSITIVE_OPERATION_SCENES.USER_PHYSICAL_DELETE : SENSITIVE_OPERATION_SCENES.USER_DELETE,
      operationReference: String(row.id),
      params: { id: String(row.id) },
      action: () => (mode === 'physical' ? deletePhysical(request) : deleteById(request)),
      onConflict: fetchData,
    });
    if (data) {
      Message.success('删除成功');
      await fetchData();
      return true;
    }
    if (data === false) {
      // 仅当接口明确返回失败时提示；MFA 取消/失败由弹窗状态机呈现，保持静默。
      Message.error({
        content: '删除失败',
        duration: 2,
      });
    }
    return false;
  };
  const handleDeleteBeforeOk = async () => {
    // 「删除用户」弹窗即唯一的意图确认（展示目标账号与删除方式），确定后直接进入 MFA 身份验证（D8 两层）。
    try {
      const success = await doDeleteData(deleteParam.value, deleteMode.value);
      if (success) {
        closeDeleteModal();
      }
    } catch (error) {
      // MFA 弹窗状态机已承担错误呈现，这里仅保留日志。
      console.error('删除用户失败:', error);
    }
  };
  const viewData = (row: any) => {
    viewParam.value = { ...row };
    viewFormVisible.value = true;
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改用户';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const resetPassword = (row: any) => {
    editParam.value = { ...row };
    resetPasswordFormVisible.value = true;
  };
  const userBind = (row: any) => {
    editParam.value = { ...row };
    userBindFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    if (editFormVisible.value) {
      editFormVisible.value = false;
    }
    if (viewFormVisible.value) {
      viewFormVisible.value = false;
    }
    if (resetPasswordFormVisible.value) {
      resetPasswordFormVisible.value = false;
    }
    if (userBindFormVisible.value) {
      userBindFormVisible.value = false;
    }
    if (deleteFormVisible.value) {
      closeDeleteModal();
    }
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: openDeleteModal,
    edit: editData,
    view: viewData,
    search,
    close: closeModal,
    resetPassword,
    userBind,
    refresh: fetchData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: openDeleteModal,
    edit: editData,
    view: viewData,
    search: fetchData,
    close: closeModal,
    resetPassword,
    userBind,
    refresh: fetchData,
  });
</script>

<style scoped lang="less">
  .delete-user {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .delete-user__name {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    line-height: 22px;
    word-break: break-all;
  }

  .delete-user__options {
    display: flex;
    gap: 16px;
  }
</style>
