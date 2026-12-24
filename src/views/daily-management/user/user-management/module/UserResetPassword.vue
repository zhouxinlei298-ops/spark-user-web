<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalSize.modalWith"
    title="用户密码重置"
    ok-text="确定"
    cancel-text="关闭"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <div class="general-container" :style="{ maxHeight: modalSize.modalHeight }">
      <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" layout="horizontal" label-align="end">
        <SpAFormItem label="账号">
          <div class="reset-readonly-field" title="账号不可修改">{{ formModel.username || '-' }}</div>
        </SpAFormItem>
        <SpAFormItem label="姓名">
          <div class="reset-readonly-field" title="姓名不可修改">{{ formModel.name || '-' }}</div>
        </SpAFormItem>
        <SpAFormItem name="password" label="新密码" :rules="formRules.password">
          <SpAInputPassword v-model:value="formModel.password" autocomplete="new-password" placeholder="请输入新密码" />
          <PasswordStrengthMeter :password="formModel.password" :min-length="6" />
        </SpAFormItem>
        <SpAFormItem name="confirmPassword" label="确认新密码" :rules="formRules.confirmPassword">
          <SpAInputPassword v-model:value="formModel.confirmPassword" autocomplete="new-password" placeholder="请再次输入新密码" />
        </SpAFormItem>
      </SpAForm>
    </div>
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
</template>

<script lang="ts" setup>
  import type { FormInstance, Rule as FieldRule } from 'antdv-next';
  import { message as Message } from 'antdv-next';
  import { getById, resetPassword } from '@/api/user';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import PasswordStrengthMeter from '@/components/PasswordStrengthMeter/index.vue';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const generateFormModel = () => {
    return {
      id: null as string | number | null,
      username: '',
      name: '',
      password: '',
      confirmPassword: '',
    };
  };

  const props = defineProps({
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
  });
  const emit = defineEmits(['event']);

  const formRef = ref<FormInstance>();
  const formModel = ref(generateFormModel());
  const mfa = useMfaAction();
  const modalSize = ref({
    modalWith: '500px',
    modalHeight: '300px',
  });
  const modalVisible = ref(false);

  // 与新建用户（UserBasicInfoForm）一致的强度口径：至少 6 位且同时包含字母与数字。
  const validatePassword = async (_rule: FieldRule, value: string) => {
    if (!value) return;
    if (value.length < 6 || !/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
      throw new Error('密码至少 6 位，且需同时包含字母和数字');
    }
    if (formModel.value.confirmPassword) {
      await formRef.value?.validateFields(['confirmPassword']).catch(() => undefined);
    }
  };

  const formRules: Record<string, FieldRule[]> = {
    password: [
      { required: true, message: '请输入新密码' },
      { validator: validatePassword, trigger: 'blur' },
    ],
    confirmPassword: [
      { required: true, message: '请再次输入新密码' },
      {
        validator: async (_rule: FieldRule, value: string) => {
          if (value && value !== formModel.value.password) {
            throw new Error('两次输入的密码不一致');
          }
        },
        trigger: 'blur',
      },
    ],
  };

  const initFormModal = (data: boolean) => {
    modalVisible.value = data;
  };
  initFormModal(props.open);
  const initFormModel = async (data: any) => {
    if (data.id !== undefined && data.id !== null) {
      const result = await getById({ id: data.id });
      formModel.value = {
        id: result.id,
        username: result.username ?? '',
        name: result.name ?? '',
        password: '',
        confirmPassword: '',
      };
    }
  };

  const reset = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = generateFormModel();
  };

  const handleClose = () => {
    reset();
    emit('event', 'close');
  };

  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 校验失败则 reject；这里用 try/catch 判定，避免把「校验通过」当成失败。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    try {
      // 后端契约 UserResetPasswordDTO 仅含 id + password；账号/姓名不参与重置。
      // runWithMfa 的 Promise 在整条流结束后 resolve；params 与重置请求体同源同值（§4.2）。
      const submitData = { id: formModel.value.id, password: formModel.value.password };
      const data = await mfa.runWithMfa<any>({
        scene: SENSITIVE_OPERATION_SCENES.USER_PASSWORD_RESET,
        operationReference: String(submitData.id),
        params: { id: String(submitData.id) },
        action: () => resetPassword(submitData),
      });
      if (data) {
        Message.success('密码重置成功');
        handleClose();
        emit('event', 'refresh');
      } else if (data === false) {
        // 仅当接口明确返回失败时提示；MFA 取消/失败由弹窗状态机呈现，保持静默。
        Message.error('密码重置失败');
      }
    } catch (error) {
      console.error('密码重置失败:', error);
    }
  };
  watchEffect(() => {
    initFormModal(props.open);
    if (props.open) {
      initFormModel(props.data);
    }
  });
</script>

<style scoped lang="less">
  // 只读值框：与 SpAInput 同高同对齐，浅底无边框，视觉上明确「不可编辑」
  .reset-readonly-field {
    display: flex;
    align-items: center;
    height: 32px;
    padding: 0 11px;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-weight: 500;
    background: var(--sp-color-fill-subtle);
    border-radius: 6px;
    cursor: not-allowed;
    word-break: break-all;
  }
</style>
