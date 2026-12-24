<template>
  <SpAModal
    :open="open"
    :title="translate('userSetting.security.sms.title')"
    :ok-text="translate('userSetting.security.sms.confirm')"
    :cancel-text="translate('userSetting.cancel')"
    :mask-closable="false"
    :width="460"
    :confirm-loading="submitting"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <div class="sms-settings">
      <SpAlert type="info" :title="translate('userSetting.security.sms.tip')" />

      <SpAForm ref="formRef" :model="formData" :rules="rules" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }">
        <SpAFormItem name="phoneNumber" :label="translate('userSetting.security.sms.phone')">
          <SpAInput
            v-model:value="formData.phoneNumber"
            :max-length="11"
            :placeholder="translate('userSetting.security.sms.phonePlaceholder')"
            allow-clear
          >
            <template #prefix>
              <SpIcon name="icon-mobile" />
            </template>
          </SpAInput>
        </SpAFormItem>
        <SpAFormItem name="code" :label="translate('userSetting.security.sms.code')">
          <SpAInput
            v-model:value="formData.code"
            :max-length="6"
            :placeholder="translate('userSetting.security.sms.codePlaceholder')"
            allow-clear
          >
            <template #prefix>
              <SpIcon name="icon-safe" />
            </template>
            <template #suffix>
              <SpAButton type="text" size="small" :disabled="sending || resendCooldown > 0" :loading="sending" @click="handleSendCode">
                {{ sendButtonText }}
              </SpAButton>
            </template>
          </SpAInput>
        </SpAFormItem>
      </SpAForm>

      <p v-if="targetMasked" class="sms-target"> {{ translate('userSetting.security.sms.sentTo') }}{{ targetMasked }} </p>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import type { Rule as FieldRule, FormInstance } from 'antdv-next';
  import { confirmSmsEnrollment, startSmsEnrollment } from '@/api/verification-credentials';
  import { translate } from '@/locale';

  const props = defineProps({
    open: { type: Boolean, default: false },
  });
  const emit = defineEmits<{ (e: 'update:open', val: boolean): void; (e: 'success'): void }>();

  const formRef = ref<FormInstance>();
  const sending = ref(false);
  const submitting = ref(false);
  const resendCooldown = ref(0);
  const targetMasked = ref('');
  const sentPhone = ref('');
  const formData = reactive({ phoneNumber: '', code: '' });
  let cooldownTimer: number | undefined;

  const rules: Record<string, FieldRule[]> = {
    phoneNumber: [
      { required: true, message: translate('userSetting.security.sms.phoneRequired') },
      { pattern: /^1[3-9]\d{9}$/, message: translate('userSetting.security.sms.phoneRule') },
    ],
    code: [
      { required: true, message: translate('userSetting.security.sms.codeRequired') },
      { pattern: /^\d{6}$/, message: translate('userSetting.security.sms.codeRule') },
    ],
  };
  const sendButtonText = computed(() => {
    if (resendCooldown.value > 0) return `${resendCooldown.value}s`;
    return sentPhone.value ? translate('userSetting.security.sms.resend') : translate('userSetting.security.sms.send');
  });

  const clearCooldown = () => {
    if (cooldownTimer !== undefined) {
      window.clearInterval(cooldownTimer);
      cooldownTimer = undefined;
    }
    resendCooldown.value = 0;
  };

  const startCooldown = (seconds: number) => {
    clearCooldown();
    resendCooldown.value = Math.max(0, Math.ceil(seconds));
    if (resendCooldown.value === 0) return;
    cooldownTimer = window.setInterval(() => {
      resendCooldown.value -= 1;
      if (resendCooldown.value <= 0) clearCooldown();
    }, 1000);
  };

  const reset = () => {
    clearCooldown();
    formData.phoneNumber = '';
    formData.code = '';
    targetMasked.value = '';
    sentPhone.value = '';
  };

  const handleSendCode = async () => {
    const phoneNumber = formData.phoneNumber.trim();
    if (!/^1[3-9]\d{9}$/.test(phoneNumber)) {
      Message.error(translate('userSetting.security.sms.phoneRule'));
      return false;
    }
    sending.value = true;
    try {
      const enrollment = await startSmsEnrollment(phoneNumber);
      sentPhone.value = phoneNumber;
      targetMasked.value = enrollment?.targetMasked || '';
      Message.success(translate('userSetting.security.sms.sent'));
      startCooldown(60);
      return true;
    } catch {
      Message.error(translate('userSetting.security.sms.sendFailed'));
      return false;
    } finally {
      sending.value = false;
    }
  };

  const handleSubmit = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    if (!sentPhone.value || sentPhone.value !== formData.phoneNumber.trim()) {
      Message.warning(translate('userSetting.security.sms.resendRequired'));
      return false;
    }
    submitting.value = true;
    try {
      await confirmSmsEnrollment(formData.code);
      Message.success(translate('userSetting.security.sms.success'));
      emit('success');
      emit('update:open', false);
      reset();
      return true;
    } catch {
      Message.error(translate('userSetting.security.sms.failed'));
      return false;
    } finally {
      submitting.value = false;
    }
  };

  const handleCancel = () => {
    reset();
    emit('update:open', false);
  };

  watch(
    () => props.open,
    (value) => {
      if (value) reset();
    },
  );
</script>

<style scoped lang="less">
  .sms-settings {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .sms-target {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
  }
</style>
