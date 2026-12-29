<template>
  <SpADrawer
    :open="drawerVisible"
    :size="'min(100vw, 1100px)'"
    :styles="{ body: { padding: 0, background: 'var(--sp-color-surface-page)' } }"
    destroy-on-hidden
    @after-open-change="handleAfterOpenChange"
    @close="requestClose"
  >
    <template #title>
      <div class="user-edit__head-title">
        <div class="user-edit__head-title-main">{{ title }}</div>
        <div v-if="formModel.userCode" class="user-edit__head-title-meta">{{ formModel.userCode }}</div>
      </div>
    </template>
    <SpASpin :spinning="initializing" class="user-edit__loading">
      <div v-if="formModel.id !== null" class="user-edit__summary">
        <span class="user-edit__summary-avatar">{{ summaryInitial }}</span>
        <div class="user-edit__summary-identity">
          <b>{{ formModel.name || formModel.username }}</b>
          <span>{{ summaryIdentity }}</span>
        </div>
        <SpATag v-if="formModel.rbacModel" color="blue">{{ formModel.rbacModel }}</SpATag>
        <SpATag :color="formModel.status ? 'success' : 'default'">{{ formModel.status ? '正常' : '停用' }}</SpATag>
      </div>
      <div ref="formRootRef" class="user-edit">
        <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
          <UserBasicInfoForm
            v-model="formModel"
            :editing="formModel.id !== null"
            :user-type-data-source="userTypeDataSource"
            :position-status-data-source="positionStatusDataSource"
            @user-type-change="requestUserTypeChange"
          />

          <UserRbacModelCard :model="formModel" @model-change="requestModelChange">
            <UserRBACEdit
              v-model="formModel.rbacData"
              :rbac-model="formModel.rbacModel"
              :user-type="formModel.userType"
              :raw-data="rawRbacData"
              :readonly="formModel.rbacModel === RBAC_MODELS.RBAC1"
            />
          </UserRbacModelCard>
        </SpAForm>

        <SpACard title="用户附加信息" variant="borderless" class="user-edit__section">
          <ExtendedAttributeForm ref="extendedFormRef" v-model="formModel.customData" type="user" @initialized="captureBaseline" />
        </SpACard>
      </div>
    </SpASpin>
    <template #footer>
      <div class="user-edit__footer">
        <button v-if="invalidCount > 0" type="button" class="user-edit__invalid-hint" @click="scrollToFirstError">
          有 {{ invalidCount }} 项需要修改
        </button>
        <span v-else-if="hasUnsavedChanges" class="user-edit__dirty-hint">有未保存的修改</span>
        <div class="user-edit__footer-actions">
          <SpAButton :disabled="saving" @click="requestClose">关闭</SpAButton>
          <SpAButton type="primary" :loading="saving" @click="handleBeforeOk">保存</SpAButton>
        </div>
      </div>
    </template>
  </SpADrawer>
</template>

<script lang="ts" setup>
  import { message as Message, Modal } from 'antdv-next';
  import type { FormInstance } from 'antdv-next';
  import { computed, nextTick, ref, watch } from 'vue';
  import { getById, save, update } from '@/api/user';
  import { RBAC_MODELS, RBAC0_ONLY_USER_TYPES, createRbacData } from '@/types/RBAC';
  import { dataSourceManager } from '@sparkzxl/ui-components';
  import { listDictOptionsByDataTypes } from '@/api/dict';
  import ExtendedAttributeForm from '@/components/ExtendedAttributeForm/index.vue';
  import UserBasicInfoForm from './UserBasicInfoForm.vue';
  import UserRbacModelCard from './UserRbacModelCard.vue';
  import UserRBACEdit from './UserRBACEdit.vue';
  import { generateFormModel, shouldClearPhoneNumber, USER_PHONE_FIELD_CODE, type UserEditFormModel } from './user-edit-model';
  import { useRbacModelSwitch } from './useRbacModelSwitch';

  const props = defineProps<{ title: string; data?: Record<string, unknown>; open: boolean }>();
  const emit = defineEmits(['event']);

  const formRef = ref<FormInstance>();
  const formRootRef = ref<HTMLElement>();
  const extendedFormRef = ref<{ validate: () => Promise<unknown> } | null>(null);
  const formModel = ref<UserEditFormModel>(generateFormModel());
  const drawerVisible = ref(false);
  const initializing = ref(false);
  const saving = ref(false);
  const rawRbacData = ref<unknown>(null);
  const userTypeDataSource = ref();
  const positionStatusDataSource = ref();
  const dataSourcesInitialized = ref(false);
  // 详情加载时的手机号原始值（掩码或空串），用于判断提交时是否需要显式清空指令。
  const originalPhoneNumber = ref('');
  let loadVersion = 0;
  // 关闭脏检查的基线快照；空串表示尚未武装（基线未稳定时不拦截关闭）。
  const baselineSnapshot = ref('');
  // 最近一次保存校验的失败项数，用于底部操作区汇总提示。
  const invalidCount = ref(0);

  const { requestModelChange, requestUserTypeChange } = useRbacModelSwitch(formModel);

  const initDataSources = async () => {
    if (dataSourcesInitialized.value) return;
    const optionMap = await listDictOptionsByDataTypes(['userType', 'positionStatus']);
    userTypeDataSource.value = dataSourceManager.createStaticSource(optionMap.userType || []);
    positionStatusDataSource.value = dataSourceManager.createStaticSource(optionMap.positionStatus || []);
    dataSourcesInitialized.value = true;
  };

  const loadUserData = async (data: Record<string, unknown> | undefined, requestVersion: number) => {
    const id = data?.id;
    // 空串 id 视为无 id：否则会带着空 id 请求详情，并以「编辑」分支提交一个空 id。
    if (typeof id !== 'string' && typeof id !== 'number') return;
    if (id === '') return;
    const result = await getById({ id });
    if (requestVersion !== loadVersion || !drawerVisible.value) return;
    originalPhoneNumber.value = result.phoneNumber ?? '';
    const userType = result.userType ?? '';
    // rbac0-only 用户类型的历史数据可能残留其他模型，加载时统一收敛为 RBAC0。
    const rbacModel = RBAC0_ONLY_USER_TYPES.has(userType) ? RBAC_MODELS.RBAC0 : (result.rbacModel ?? '');
    formModel.value = {
      id: result.id,
      userCode: result.userCode ?? '',
      userType,
      rbacModel,
      username: result.username ?? '',
      name: result.name ?? '',
      nickname: result.nickname ?? '',
      organizationIdList: result.organizationIdList ?? [],
      roleIdList: result.roleIdList ?? [],
      stationIdList: result.stationIdList ?? [],
      email: result.email ?? '',
      emailVerified: result.emailVerified ?? false,
      birthdate: result.birthdate ?? '',
      gender: result.gender ?? '',
      phoneNumber: result.phoneNumber ?? '',
      phoneNumberVerified: result.phoneNumberVerified ?? false,
      address: result.address ?? '',
      avatar: result.avatar ?? [],
      positionStatus: result.positionStatus ?? 1,
      status: result.status ?? true,
      customData: result.customData ?? {},
      rbacData: createRbacData(userType),
    };
    rawRbacData.value = result.rbacData ?? null;
  };

  const reset = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    invalidCount.value = 0;
    rawRbacData.value = null;
    baselineSnapshot.value = '';
    originalPhoneNumber.value = '';
    formModel.value = generateFormModel();
  };

  const snapshotModel = () => JSON.stringify(formModel.value);
  const captureBaseline = () => {
    baselineSnapshot.value = snapshotModel();
  };
  const isDirty = () => baselineSnapshot.value !== '' && baselineSnapshot.value !== snapshotModel();
  const hasUnsavedChanges = computed(() => isDirty());
  const summaryInitial = computed(() => (formModel.value.name || formModel.value.username || '?').slice(0, 1));
  const summaryIdentity = computed(() => [formModel.value.username, formModel.value.nickname].filter(Boolean).join(' · '));

  const scrollToFirstError = () => {
    const firstError = formRootRef.value?.querySelector('.ant-form-item-has-error');
    firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  // antdv-next Drawer 打开后会把焦点落到首个可聚焦元素，导致正文被滚到中部、身份摘要被顶出视口；
  // 保留焦点语义，只把正文滚回顶部，让用户先看到「正在编辑谁」。
  const handleAfterOpenChange = (open: boolean) => {
    if (!open) return;
    requestAnimationFrame(() => {
      formRootRef.value?.closest('.ant-drawer-body')?.scrollTo({ top: 0 });
    });
  };

  const initializeForm = async (data: Record<string, unknown> | undefined) => {
    loadVersion += 1;
    const requestVersion = loadVersion;
    reset();
    initializing.value = true;
    try {
      await initDataSources();
      if (requestVersion !== loadVersion || !drawerVisible.value) return;
      await loadUserData(data, requestVersion);
    } catch (_error) {
      if (requestVersion === loadVersion) Message.error('用户信息加载失败，请重试');
    } finally {
      if (requestVersion === loadVersion) {
        initializing.value = false;
        // 等本帧 watcher（如 UserRBACEdit 的 rawData 转换）跑完再记基线；
        // ExtendedAttributeForm 异步规范化 customData 完成后会通过 initialized 事件再次捕获。
        await nextTick();
        if (requestVersion === loadVersion && drawerVisible.value) captureBaseline();
      }
    }
  };

  const discardAndClose = () => {
    drawerVisible.value = false;
    loadVersion += 1;
    reset();
    emit('event', 'close');
  };

  const requestClose = () => {
    // 抽屉为受控模式：所有关闭路径都经过这里，保存中不允许关闭。
    if (saving.value) return;
    if (isDirty()) {
      Modal.confirm({
        title: '确认关闭',
        content: '当前修改尚未保存，关闭后将丢失，是否继续？',
        okText: '放弃修改并关闭',
        cancelText: '继续编辑',
        onOk: discardAndClose,
      });
      return;
    }
    discardAndClose();
  };

  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
      invalidCount.value = 0;
    } catch {
      // 不依赖 validate() reject 值的私有结构：等错误态落到 DOM 后按实际错误字段计数，
      // 同时把焦点/滚动带到第一个错误项。
      await nextTick();
      invalidCount.value = formRootRef.value?.querySelectorAll('.ant-form-item-has-error').length ?? 0;
      scrollToFirstError();
      return;
    }
    // 扩展属性（如租户模板的身份证号/注册类型）带独立必填规则：提交前前置校验，
    // 失败时与主表单共用「有 N 项需要修改」汇总与滚动定位，不再依赖服务端拒绝后静默返回。
    try {
      await extendedFormRef.value?.validate();
    } catch {
      await nextTick();
      invalidCount.value = formRootRef.value?.querySelectorAll('.ant-form-item-has-error').length ?? 0;
      Message.error(invalidCount.value > 0 ? `有 ${invalidCount.value} 项扩展属性需要修改` : '扩展属性校验未通过');
      scrollToFirstError();
      return;
    }
    const submitData = {
      ...formModel.value,
      rbacData: {
        ...formModel.value.rbacData,
        rbac2: {
          dataList: formModel.value.rbacData.rbac2.dataList.map((item) => ({
            organizationType: item.organizationType,
            organizationId: item.organizationId,
            roleIdList: item.roleIdList,
            stationIdList: item.stationIdList,
          })),
        },
      },
    };
    // 编辑时清空了原有手机号：业务列是 NOT_NULL 更新策略，必须显式下发清空指令，
    // 后端才会把列置空并删除保护投影；掩码值原样回传由后端保留协议兜住，无需处理。
    // 清空指令只在需要时随载荷下发，不进入表单状态（避免脏检查把它当表单字段）。
    const clearPhoneNumber = submitData.id !== null && shouldClearPhoneNumber(originalPhoneNumber.value, formModel.value.phoneNumber);
    const payload = clearPhoneNumber ? { ...submitData, protectedClearFieldCodes: [USER_PHONE_FIELD_CODE] } : submitData;
    try {
      saving.value = true;
      const result = submitData.id !== null ? await update(payload) : await save(submitData);
      if (!result) {
        Message.error('操作失败');
        return;
      }
      Message.success('操作成功');
      drawerVisible.value = false;
      loadVersion += 1;
      reset();
      emit('event', 'close');
      emit('event', 'refresh');
    } catch (error) {
      // 服务端拒绝（如扩展属性服务端二次校验）在此显式提示：信封 toast 未必可达，
      // 静默会让用户误以为保存成功（2026-12-29 演练 P3）。
      const envelope = (error as { data?: { message?: string; errorMessage?: string } } | undefined)?.data;
      Message.error(envelope?.errorMessage || envelope?.message || '保存失败，请检查表单后重试');
    } finally {
      saving.value = false;
    }
  };

  watch(
    () => props.open,
    async (open) => {
      drawerVisible.value = open;
      if (open) await initializeForm(props.data);
      else loadVersion += 1;
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .user-edit__head-title {
    display: grid;
    gap: 1px;
  }
  .user-edit__head-title-main {
    font-size: 15px;
    font-weight: 600;
    line-height: 24px;
  }
  .user-edit__head-title-meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    font-weight: 400;
    line-height: 20px;
  }
  // 抽屉头下方的身份摘要：编辑态固定展示，滚动正文时仍保留当前用户上下文。
  .user-edit__summary {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 24px;
    border-bottom: 1px solid var(--sp-color-border-default);
    // 抽屉正文使用 surface-page 灰底；身份摘要改用默认白底并加轻阴影，让顶部用户信息更醒目（反馈 #2）。
    background: var(--sp-color-surface-container);
    box-shadow: 0 2px 8px rgb(0 0 0 / 4%);
  }
  .user-edit__summary-avatar {
    display: grid;
    width: 36px;
    height: 36px;
    flex: none;
    place-items: center;
    border-radius: 50%;
    color: rgb(var(--sp-primary-rgb-6));
    background: var(--sp-primary-soft);
    font-weight: 600;
  }
  .user-edit__summary-identity {
    display: grid;
    min-width: 0;
    gap: 1px;
    margin-right: auto;
    b {
      overflow: hidden;
      font-size: 13px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    span {
      overflow: hidden;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  .user-edit__loading {
    display: block;
    min-height: 320px;
  }
  .user-edit {
    padding: 16px 16px 24px;
  }
  // 抽屉底为灰底画布（surface-page），分区卡片统一描边与 V2 block 圆角，形成层次。
  // 通过分区根 class 命中卡片根节点，不穿透组件内部结构。
  .user-edit__section {
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-block);
  }
  .ant-form > .user-edit__section:first-child {
    margin-top: 0;
  }
  .user-edit__section {
    margin-top: 16px;
  }
  .user-edit__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .user-edit__footer-actions {
    display: flex;
    gap: 8px;
  }
  .user-edit__dirty-hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    &::before {
      content: '';
      display: inline-block;
      width: 6px;
      height: 6px;
      margin-right: 6px;
      border-radius: 50%;
      background: rgb(var(--sp-primary-rgb-6));
      vertical-align: 2px;
    }
  }
  .user-edit__invalid-hint {
    padding: 0;
    border: 0;
    color: var(--sp-danger-6);
    background: none;
    font-size: 12px;
    cursor: pointer;
    &:hover {
      text-decoration: underline;
    }
  }
</style>
