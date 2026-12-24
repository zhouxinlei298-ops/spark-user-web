<template>
  <SpAModal
    :open="open"
    :title="translate('userSetting.security.password.title')"
    :ok-text="translate('userSetting.security.password.confirm')"
    :cancel-text="translate('userSetting.cancel')"
    :mask-closable="false"
    :width="560"
    :confirm-loading="submitting"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <SpAForm ref="formRef" :model="formData" :rules="rules" :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
      <SpAFormItem name="phoneNumber" :label="translate('userSetting.security.password.phone')">
        <SpAInput v-model:value="formData.phoneNumber" :readonly="profilePhoneLocked" :placeholder="phonePlaceholder">
          <template #addonAfter>{{ translate('userSetting.security.password.phoneTip') }}</template>
        </SpAInput>
      </SpAFormItem>
      <SpAFormItem name="verificationCode" :label="translate('userSetting.security.password.code')">
        <SpAInput
          v-model:value="formData.verificationCode"
          :placeholder="translate('userSetting.security.password.codePlaceholder')"
          allow-clear
        >
          <template #addonAfter>
            <SpAButton type="text" size="small" :disabled="countdown > 0 || sendingCode" :loading="sendingCode" @click="handleSendCode">
              {{ countdown > 0 ? `${countdown}s` : translate('userSetting.security.password.sendCode') }}
            </SpAButton>
          </template>
        </SpAInput>
      </SpAFormItem>
      <SpAFormItem name="password" :label="translate('userSetting.security.password.newPassword')">
        <SpAInputPassword
          v-model:value="formData.password"
          :placeholder="translate('userSetting.security.password.newPasswordPlaceholder')"
          allow-clear
        />
        <PasswordStrengthMeter :password="formData.password" :min-length="6" :show-rules="false" />
      </SpAFormItem>
      <SpAFormItem name="confirmPassword" :label="translate('userSetting.security.password.confirmPassword')">
        <SpAInputPassword
          v-model:value="formData.confirmPassword"
          :placeholder="translate('userSetting.security.password.confirmPasswordPlaceholder')"
          allow-clear
        />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, onUnmounted, reactive, ref, watch } from 'vue';
  import { message as Message, notification as Notification } from 'antdv-next';
  import type { Rule as FieldRule, FormInstance } from 'antdv-next';
  import { sendMyPasswordChangeCode, changeMyPassword } from '@/api/user-settings';
  import PasswordStrengthMeter from '@/components/PasswordStrengthMeter/index.vue';
  import { UserInfo } from '@/store/modules/user/types';
  import { translate } from '@/locale';
  import { isMaskedValue } from '@/utils/util';

  const props = defineProps({
    open: { type: Boolean, default: false },
    data: { type: Object as () => UserInfo, default: () => ({}) },
  });
  const emit = defineEmits<{ (e: 'update:open', val: boolean): void; (e: 'success'): void }>();

  const COUNTDOWN_SECONDS = 60;

  const formRef = ref<FormInstance>();
  const submitting = ref(false);
  const sendingCode = ref(false);
  const countdown = ref(0);
  let timerId: ReturnType<typeof setInterval> | null = null;

  const formData = reactive({ phoneNumber: '', verificationCode: '', password: '', confirmPassword: '' });

  // BFF 会话下发的手机号是脱敏值（如 188****0664），不能作为短信发送目标：此时不预填并要求用户
  // 输入完整手机号；只有拿到明文手机号时才回填并锁定该字段。
  const profilePhone = computed(() => props.data?.phoneNumber ?? '');
  const maskedProfilePhone = computed(() => (isMaskedValue(profilePhone.value) ? profilePhone.value : ''));
  const profilePhoneLocked = computed(() => profilePhone.value !== '' && maskedProfilePhone.value === '');
  const phonePlaceholder = computed(() =>
    maskedProfilePhone.value ? `当前绑定 ${maskedProfilePhone.value}，请输入完整手机号` : undefined,
  );

  const rules = computed<Record<string, FieldRule[]>>(() => ({
    phoneNumber: [{ required: true, message: translate('userSetting.security.password.phoneRequired') }],
    verificationCode: [{ required: true, message: translate('userSetting.security.password.codeRequired') }],
    password: [
      { required: true, message: translate('userSetting.security.password.newPasswordRequired') },
      {
        validator: async (_rule, value: string) => {
          if (!value) return;
          if (value.length < 6 || !/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
            throw new Error(translate('userSetting.security.password.passwordRule'));
          }
          if (formData.confirmPassword) await formRef.value?.validateFields(['confirmPassword']).catch(() => undefined);
        },
      },
    ],
    confirmPassword: [
      { required: true, message: translate('userSetting.security.password.confirmPasswordRequired') },
      {
        validator: async (_rule, value: string) => {
          if (value && value !== formData.password) {
            throw new Error(translate('userSetting.security.password.confirmPasswordMismatch'));
          }
        },
      },
    ],
  }));

  const startCountdown = () => {
    countdown.value = COUNTDOWN_SECONDS;
    timerId = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0 && timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }, 1000);
  };

  const resetForm = () => {
    formData.phoneNumber = maskedProfilePhone.value ? '' : profilePhone.value;
    formData.verificationCode = '';
    formData.password = '';
    formData.confirmPassword = '';
    formRef.value?.clearValidate();
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    countdown.value = 0;
  };

  watch(
    () => props.open,
    (val) => {
      if (val) resetForm();
    },
  );

  const handleSendCode = async () => {
    if (!formData.phoneNumber) {
      Notification.warning({ title: '提示', description: translate('userSetting.security.password.phoneRequired') });
      return;
    }
    sendingCode.value = true;
    try {
      await sendMyPasswordChangeCode(formData.phoneNumber);
      Notification.success({ title: '发送成功', description: '验证码已发送，请查收' });
      startCountdown();
    } catch (error) {
      Notification.error({ title: '发送失败', description: (error as Error).message });
    } finally {
      sendingCode.value = false;
    }
  };

  const handleSubmit = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    submitting.value = true;
    try {
      await changeMyPassword({
        phoneNumber: formData.phoneNumber,
        verificationCode: formData.verificationCode,
        password: formData.password,
      });
      Message.success('密码修改成功，请重新登录');
      emit('success');
      emit('update:open', false);
    } catch {
      Message.error({ content: '密码修改失败，请检查验证码是否正确', duration: 2 });
    } finally {
      submitting.value = false;
    }
  };

  const handleCancel = () => emit('update:open', false);

  onUnmounted(() => {
    if (timerId) clearInterval(timerId);
  });
</script>
