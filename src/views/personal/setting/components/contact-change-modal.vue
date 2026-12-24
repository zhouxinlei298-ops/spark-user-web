<template>
  <SpAModal
    :open="open"
    :title="modalTitle"
    :ok-text="translate('userSetting.security.contact.confirm')"
    :cancel-text="translate('userSetting.cancel')"
    :mask-closable="false"
    :width="480"
    :confirm-loading="submitting"
    :ok-button-props="{ disabled: !challenge }"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <div class="contact-change">
      <SpAlert type="info" :title="channelTip" />

      <SpAForm ref="formRef" :model="formData" :rules="rules" layout="vertical">
        <SpAFormItem name="target" :label="targetLabel">
          <SpAInput
            v-if="!challenge"
            v-model:value="formData.target"
            :max-length="channel === 'phone' ? 11 : 254"
            :placeholder="targetPlaceholder"
            allow-clear
          >
            <template #prefix><SpIcon v-if="channel === 'phone'" name="icon-mobile" /><SpIcon v-else name="icon-email" /></template>
          </SpAInput>
          <SpAInput v-else v-model:value="challenge.maskedTarget" readonly>
            <template #prefix><SpIcon v-if="channel === 'phone'" name="icon-mobile" /><SpIcon v-else name="icon-email" /></template>
          </SpAInput>
        </SpAFormItem>

        <SpAFormItem name="code" :label="translate('userSetting.security.contact.code')">
          <SpAInput
            v-model:value="formData.code"
            :max-length="6"
            :placeholder="translate('userSetting.security.contact.codePlaceholder')"
            :disabled="!challenge"
            allow-clear
          >
            <template #prefix><SpIcon name="icon-safe" /></template>
            <template #suffix>
              <SpAButton type="text" size="small" :disabled="!canSendCode" :loading="sending" @click="startChange">
                {{ sendButtonText }}
              </SpAButton>
            </template>
          </SpAInput>
        </SpAFormItem>
      </SpAForm>

      <p v-if="challenge" class="masked-target">
        {{ translate(channel === 'phone' ? 'userSetting.security.contact.sentToPhone' : 'userSetting.security.contact.sentToEmail') }}
        {{ challenge.maskedTarget }}
      </p>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, onUnmounted, reactive, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import type { Rule as FieldRule, FormInstance } from 'antdv-next';
  import { translate } from '@/locale';
  import {
    confirmMyEmailContactChange,
    confirmMyPhoneContactChange,
    startMyEmailContactChange,
    startMyPhoneContactChange,
    maskContactTarget,
    type ContactChangeChallenge,
    type ContactChannel,
  } from '@/api/user-settings';

  const props = defineProps<{
    open: boolean;
    channel: ContactChannel;
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'success', channel: ContactChannel): void;
  }>();

  const RESEND_SECONDS = 60;
  const formRef = ref<FormInstance>();
  const sending = ref(false);
  const submitting = ref(false);
  const challenge = ref<ContactChangeChallenge>();
  const startedTarget = ref('');
  const resendCooldown = ref(0);
  const formData = reactive({ target: '', code: '' });
  let cooldownTimer: number | undefined;

  const modalTitle = computed(() =>
    translate(props.channel === 'phone' ? 'userSetting.security.contact.phoneTitle' : 'userSetting.security.contact.emailTitle'),
  );
  const channelTip = computed(() =>
    translate(props.channel === 'phone' ? 'userSetting.security.contact.phoneTip' : 'userSetting.security.contact.emailTip'),
  );
  const targetLabel = computed(() =>
    translate(props.channel === 'phone' ? 'userSetting.label.phone' : 'userSetting.basicInfo.form.label.email'),
  );
  const targetPlaceholder = computed(() =>
    translate(
      props.channel === 'phone' ? 'userSetting.security.contact.phonePlaceholder' : 'userSetting.security.contact.emailPlaceholder',
    ),
  );
  const sendButtonText = computed(() =>
    resendCooldown.value > 0
      ? `${resendCooldown.value}s`
      : translate(challenge.value ? 'userSetting.security.contact.resend' : 'userSetting.security.contact.send'),
  );
  const canSendCode = computed(() => resendCooldown.value === 0 && (Boolean(challenge.value) || formData.target.trim() !== ''));

  const targetPattern = computed(() => (props.channel === 'phone' ? /^1[3-9]\d{9}$/ : /^[^\s@]+@[^\s@]+\.[^\s@]+$/));
  const rules = computed<Record<string, FieldRule[]>>(() => ({
    target: [
      { required: true, message: translate('userSetting.security.contact.targetRequired') },
      { match: targetPattern.value, message: translate('userSetting.security.contact.targetInvalid') },
    ],
    code: [
      { required: true, message: translate('userSetting.security.contact.codeRequired') },
      { match: /^\d{6}$/, message: translate('userSetting.security.contact.codeRule') },
    ],
  }));

  const clearCooldown = () => {
    if (cooldownTimer !== undefined) {
      window.clearInterval(cooldownTimer);
      cooldownTimer = undefined;
    }
    resendCooldown.value = 0;
  };

  const startCooldown = () => {
    clearCooldown();
    resendCooldown.value = RESEND_SECONDS;
    cooldownTimer = window.setInterval(() => {
      resendCooldown.value -= 1;
      if (resendCooldown.value <= 0) clearCooldown();
    }, 1000);
  };

  const reset = () => {
    clearCooldown();
    formData.target = '';
    formData.code = '';
    challenge.value = undefined;
    startedTarget.value = '';
  };

  const startChange = async () => {
    const target = startedTarget.value || formData.target.trim();
    if (!targetPattern.value.test(target)) {
      Message.error(translate('userSetting.security.contact.targetInvalid'));
      return;
    }
    sending.value = true;
    try {
      const result = props.channel === 'phone' ? await startMyPhoneContactChange(target) : await startMyEmailContactChange(target);
      if (result !== true) {
        Message.error(translate('userSetting.security.contact.startFailed'));
        return;
      }
      startedTarget.value = target;
      challenge.value = { maskedTarget: maskContactTarget(props.channel, target) };
      formData.code = '';
      Message.success(translate('userSetting.security.contact.sent'));
      startCooldown();
    } catch {
      Message.error(translate('userSetting.security.contact.startFailed'));
    } finally {
      sending.value = false;
    }
  };

  const handleSubmit = async () => {
    if (!challenge.value) return false;
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    submitting.value = true;
    try {
      await (props.channel === 'phone'
        ? confirmMyPhoneContactChange(startedTarget.value, formData.code)
        : confirmMyEmailContactChange(startedTarget.value, formData.code));
      Message.success(translate('userSetting.security.contact.success'));
      emit('success', props.channel);
      emit('update:open', false);
      reset();
      return true;
    } catch {
      Message.error(translate('userSetting.security.contact.confirmFailed'));
      return false;
    } finally {
      submitting.value = false;
    }
  };

  const handleCancel = () => {
    reset();
    emit('update:open', false);
  };

  onUnmounted(clearCooldown);

  watch(
    () => props.open,
    (value) => {
      if (value) reset();
    },
  );
</script>

<style scoped lang="less">
  .contact-change {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .masked-target {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
  }
</style>
