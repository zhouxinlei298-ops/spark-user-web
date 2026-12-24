<template>
  <SpAModal
    :open="open"
    :title="translate('userSetting.security.totp.title')"
    :ok-text="translate('userSetting.security.totp.confirm')"
    :cancel-text="translate('userSetting.cancel')"
    :mask-closable="false"
    :width="460"
    :confirm-loading="submitting"
    :ok-button-props="{ disabled: !otpAuthUri }"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <div class="totp-settings">
      <SpAlert type="info" :title="translate('userSetting.security.totp.tip')" />

      <div class="qr-section">
        <SpASpin v-if="generating" size="large" />
        <template v-else-if="otpAuthUri">
          <SpAQRCode
            class="qr-image"
            :value="otpAuthUri"
            :size="180"
            :bordered="false"
            :margin-size="1"
            error-level="M"
            color="#1d2129"
            bg-color="#ffffff"
            :aria-label="translate('userSetting.security.totp.qrAlt')"
          />
          <SpATypographyLink v-if="otpAuthUri" class="totp-uri-link" :href="otpAuthUri">
            {{ translate('userSetting.security.totp.manualLink') }}
          </SpATypographyLink>
        </template>
        <SpAButton v-else :loading="generating" @click="handleGenerateQrCode">
          {{ translate('userSetting.security.totp.generate') }}
        </SpAButton>
      </div>

      <SpAForm ref="formRef" :model="formData" :rules="rules" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }">
        <SpAFormItem name="code" :label="translate('userSetting.security.totp.code')">
          <SpAInputOTP v-model:value="formData.code" class="totp-code" :length="6" input-mode="numeric" autocomplete="one-time-code" />
        </SpAFormItem>
      </SpAForm>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { reactive, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import type { Rule as FieldRule, FormInstance } from 'antdv-next';
  import { confirmTotpEnrollment, startTotpEnrollment } from '@/api/verification-credentials';
  import { isOtpAuthUri } from '@/utils/qr-code';
  import { translate } from '@/locale';

  const props = defineProps({
    open: { type: Boolean, default: false },
  });
  const emit = defineEmits<{ (e: 'update:open', val: boolean): void; (e: 'success'): void }>();

  const formRef = ref<FormInstance>();
  const generating = ref(false);
  const submitting = ref(false);
  const otpAuthUri = ref('');
  const formData = reactive({ code: '' });
  const rules: Record<string, FieldRule[]> = {
    code: [
      { required: true, message: translate('userSetting.security.totp.codeRequired') },
      { pattern: /^\d{6}$/, message: translate('userSetting.security.totp.codeRule') },
    ],
  };

  const reset = () => {
    otpAuthUri.value = '';
    formData.code = '';
  };

  const handleGenerateQrCode = async () => {
    generating.value = true;
    try {
      const enrollment = await startTotpEnrollment();
      if (!enrollment?.otpAuthUri || !isOtpAuthUri(enrollment.otpAuthUri)) {
        Message.error(translate('userSetting.security.totp.generateFailed'));
        return;
      }
      otpAuthUri.value = enrollment.otpAuthUri;
    } catch {
      Message.error(translate('userSetting.security.totp.generateFailed'));
    } finally {
      generating.value = false;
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
    submitting.value = true;
    try {
      await confirmTotpEnrollment(formData.code);
      Message.success(translate('userSetting.security.totp.success'));
      emit('success');
      emit('update:open', false);
      reset();
      return true;
    } catch {
      Message.error(translate('userSetting.security.totp.failed'));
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
      if (value) {
        reset();
        handleGenerateQrCode();
      }
    },
  );
</script>

<style scoped lang="less">
  .totp-settings {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .qr-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 180px;
  }

  .totp-code {
    width: 100%;
  }

  .qr-image {
    width: 180px;
    height: 180px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
  }

  .totp-uri-link {
    font-size: 13px;
  }
</style>
