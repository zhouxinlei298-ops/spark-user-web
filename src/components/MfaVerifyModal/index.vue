<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="460"
    :title="translate('mfa.title')"
    :ok-text="translate(okText)"
    :cancel-text="translate('mfa.cancel')"
    :confirm-loading="confirmLoading"
    :mask-closable="false"
    :z-index="MFA_MODAL_Z_INDEX"
    :ok-button-props="okButtonProps"
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <div class="mfa-verify">
      <!-- 输码态：操作摘要上屏（信任锚）+ 方法选择 + 6 位码 -->
      <template v-if="flow.phase === 'challenging'">
        <div class="mfa-summary">
          <span class="mfa-summary-label">{{ translate('mfa.summaryLabel') }}</span>
          <span class="mfa-summary-text">{{ flow.challenge?.summary }}</span>
        </div>
        <div v-if="methods.length > 1" class="mfa-methods">
          <SpARadioGroup :value="flow.method" button-style="solid" @update:value="handleMethodChange">
            <SpARadioButton v-for="item in methods" :key="item" :value="item">
              {{ translate(item === 'SMS_OTP' ? 'mfa.methodSms' : item === 'WEBAUTHN' ? 'mfa.methodWebauthn' : 'mfa.methodTotp') }}
            </SpARadioButton>
          </SpARadioGroup>
        </div>
        <div class="mfa-tip">{{ methodTip }}</div>
        <template v-if="flow.method === 'WEBAUTHN'">
          <div class="webauthn-panel">
            <SpAButton type="primary" :loading="flow.loading" @click="emit('webauthnVerify')">
              {{ translate('mfa.webauthnVerify') }}
            </SpAButton>
            <div class="webauthn-hint">{{ translate('mfa.webauthnTip') }}</div>
          </div>
        </template>
        <SpAInputOTP
          v-else
          v-model:value="code"
          class="mfa-code"
          :length="6"
          input-mode="numeric"
          autocomplete="one-time-code"
          @keydown.enter="submitVerify"
        />
        <div class="mfa-footer">
          <span v-if="remaining > 0" class="mfa-countdown">{{ t('mfa.expiresIn', { seconds: remaining }) }}</span>
          <span v-else class="mfa-countdown mfa-countdown-expired">{{ translate('mfa.challengeExpired') }}</span>
          <SpATypographyLink v-if="flow.method === 'SMS_OTP'" :disabled="flow.loading || resendRemaining > 0" @click="handleResend">
            {{ resendRemaining > 0 ? t('mfa.resendAfter', { seconds: resendRemaining }) : translate('mfa.resend') }}
          </SpATypographyLink>
        </div>
        <div v-if="flow.errorText" class="mfa-error">{{ flow.errorText }}</div>
      </template>

      <!-- 知识步（0013 §7）：操作摘要 + 密码再验证（先行于输码/仪式；错密共享 5 次预算） -->
      <template v-else-if="flow.phase === 'knowledge'">
        <div class="mfa-summary">
          <span class="mfa-summary-label">{{ translate('mfa.summaryLabel') }}</span>
          <span class="mfa-summary-text">{{ flow.challenge?.summary }}</span>
        </div>
        <SpAlert type="info" :title="translate('mfa.knowledgeTip')" class="mfa-knowledge-tip" />
        <SpAInputPassword
          v-model:value="password"
          class="mfa-password"
          :placeholder="translate('mfa.passwordPlaceholder')"
          autocomplete="current-password"
          @keydown.enter="submitKnowledge"
        />
        <div class="mfa-footer">
          <span v-if="remaining > 0" class="mfa-countdown">{{ t('mfa.expiresIn', { seconds: remaining }) }}</span>
        </div>
        <div v-if="flow.errorText" class="mfa-error">{{ flow.errorText }}</div>
      </template>

      <!-- 无可用因子：弹窗内嵌快速绑定（不跳页）。Tier-1 只能由 Passkey 满足，注册 Passkey；其余扫码绑定 TOTP -->
      <template v-else-if="flow.phase === 'binding' && flow.bindMethod === 'WEBAUTHN'">
        <SpAlert type="warning" :title="translate('mfa.passkeyBindingTip')" />
        <div class="passkey-binding">
          <div class="mfa-binding-hint">{{ translate('mfa.passkeyBindingHint') }}</div>
        </div>
      </template>
      <template v-else-if="flow.phase === 'binding'">
        <SpAlert type="warning" :title="translate('mfa.bindingTip')" />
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
              :aria-label="translate('mfa.bindingQrAlt')"
            />
            <SpATypographyLink :href="otpAuthUri" class="totp-uri-link">
              {{ translate('mfa.bindingManualLink') }}
            </SpATypographyLink>
          </template>
          <SpAButton v-else :loading="generating" @click="handleGenerateQrCode">
            {{ translate('mfa.bindingGenerate') }}
          </SpAButton>
        </div>
        <SpAInputOTP v-model:value="bindingCode" class="mfa-code" :length="6" input-mode="numeric" autocomplete="one-time-code" />
        <div class="mfa-binding-hint">{{ translate('mfa.bindingHint') }}</div>
      </template>

      <!-- 执行中：验证成功静默衔接 -->
      <template v-else-if="flow.phase === 'executing'">
        <div class="mfa-terminal">
          <SpASpin size="large" />
          <div class="mfa-terminal-text">{{ translate('mfa.executing') }}</div>
        </div>
      </template>

      <!-- 已消费 / 已失效（双开、重放）：专用文案，非"无权限" -->
      <template v-else-if="flow.phase === 'conflict'">
        <SpAResult status="info" :title="translate('mfa.conflictTitle')" :sub-title="translate('mfa.conflictText')" />
      </template>

      <!-- 业务失败：透出业务错误并如实告知需重新验证 -->
      <template v-else-if="flow.phase === 'failed'">
        <SpAResult status="error" :title="translate('mfa.failedTitle')">
          <template #subTitle>
            <div class="mfa-failed-text">
              <div>{{ flow.businessErrorText }}</div>
              <div class="mfa-failed-hint">{{ translate('mfa.failedHint') }}</div>
            </div>
          </template>
        </SpAResult>
      </template>

      <!-- 挑战失效（码错×5 / 超时）：不自动重建，须用户点击重新发起 -->
      <template v-else-if="flow.phase === 'expired'">
        <SpAResult status="info" :title="translate('mfa.expiredTitle')" :sub-title="translate('mfa.expiredText')" />
      </template>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import {
    browserPublicKeyCreationOptions,
    getPasskeyRegistrationOptions,
    passkeyRegistrationProof,
    registerPasskey,
    type WebAuthnRegistrationCredential,
  } from '@/api/passkeys';
  import { confirmTotpEnrollment, startTotpEnrollment } from '@/api/verification-credentials';
  import { isOtpAuthUri } from '@/utils/qr-code';
  import { translate } from '@/locale';
  import { i18n } from '@/locale/i18n';
  import { parseExpiryMillis, type MfaFlowState } from '@/composables/useMfaAction';

  const props = defineProps<{
    flow: MfaFlowState;
  }>();

  const emit = defineEmits<{
    (event: 'verify', code: string): void;
    (event: 'webauthnVerify'): void;
    (event: 'cancel'): void;
    (event: 'resend'): void;
    (event: 'methodChange', method: string): void;
    (event: 'bound'): void;
    (event: 'expiredRetry'): void;
    (event: 'failedRetry'): void;
  }>();

  const RESEND_COOLDOWN_SECONDS = 60;
  /**
   * 步进验证是触发链路的最后一步，必须压在发起它的确认框之上（B15）：
   * Modal.confirm 的 onOk 若 await runWithMfa 会保持打开（z-index 2000），低于它的验证弹窗将无法操作。
   */
  const MFA_MODAL_Z_INDEX = 2100;
  const { t } = i18n.global;

  const code = ref('');
  const bindingCode = ref('');
  const password = ref('');
  const remaining = ref(0);
  const resendRemaining = ref(0);
  const generating = ref(false);
  const submittingBinding = ref(false);
  const otpAuthUri = ref('');
  let timer: ReturnType<typeof setInterval> | null = null;
  let resendTimer: ReturnType<typeof setInterval> | null = null;

  const modalVisible = computed({
    get: () => props.flow.visible,
    set: (value: boolean) => {
      if (!value) {
        emit('cancel');
      }
    },
  });

  const confirmLoading = computed(() => (props.flow.phase === 'binding' ? submittingBinding.value : props.flow.loading));

  const methods = computed(() => props.flow.challenge?.methods ?? []);

  const bindingPasskey = computed(() => props.flow.phase === 'binding' && props.flow.bindMethod === 'WEBAUTHN');

  const okText = computed(() => {
    if (bindingPasskey.value) return 'mfa.passkeyBindingConfirm';
    if (props.flow.phase === 'binding') return 'mfa.bindingConfirm';
    if (props.flow.phase === 'expired' || props.flow.phase === 'failed') return 'mfa.retryCreate';
    if (props.flow.phase === 'conflict') return 'mfa.close';
    return 'mfa.confirm';
  });

  const okButtonProps = computed(() => {
    if (props.flow.phase === 'executing') {
      return { disabled: true };
    }
    if (props.flow.phase === 'binding' && !bindingPasskey.value) {
      return { disabled: !otpAuthUri.value };
    }
    return {};
  });

  const methodTip = computed(() => {
    if (props.flow.method === 'SMS_OTP') {
      return translate('mfa.smsTip');
    }
    if (props.flow.method === 'WEBAUTHN') {
      return translate('mfa.webauthnMethodTip');
    }
    return translate('mfa.totpTip');
  });

  const stopTimer = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  const stopResendTimer = () => {
    if (resendTimer) {
      clearInterval(resendTimer);
      resendTimer = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    remaining.value = Math.max(0, Math.round((parseExpiryMillis(props.flow.challenge?.expiresAt) - Date.now()) / 1000));
    timer = setInterval(() => {
      remaining.value -= 1;
      if (remaining.value <= 0) {
        stopTimer();
      }
    }, 1000);
  };

  const startResendTimer = () => {
    stopResendTimer();
    if (props.flow.method !== 'SMS_OTP') {
      resendRemaining.value = 0;
      return;
    }
    resendRemaining.value = RESEND_COOLDOWN_SECONDS;
    resendTimer = setInterval(() => {
      resendRemaining.value -= 1;
      if (resendRemaining.value <= 0) {
        stopResendTimer();
      }
    }, 1000);
  };

  const submitVerify = () => {
    if (props.flow.loading) {
      return;
    }
    if (!/^\d{6}$/.test(code.value)) {
      Message.warning(translate('mfa.codeRequired'));
      return;
    }
    emit('verify', code.value);
  };

  /** 知识阶段提交：密码非空即提交（复用 verify 事件，composable 按 phase 分流）。 */
  const submitKnowledge = () => {
    if (props.flow.loading) {
      return;
    }
    if (!password.value) {
      Message.warning(translate('mfa.passwordRequired'));
      return;
    }
    emit('verify', password.value);
    password.value = '';
  };

  const handleGenerateQrCode = async () => {
    generating.value = true;
    try {
      const enrollment = await startTotpEnrollment();
      if (!enrollment?.otpAuthUri || !isOtpAuthUri(enrollment.otpAuthUri)) {
        Message.error(translate('mfa.bindingGenerateFailed'));
        return;
      }
      otpAuthUri.value = enrollment.otpAuthUri;
    } catch {
      Message.error(translate('mfa.bindingGenerateFailed'));
    } finally {
      generating.value = false;
    }
  };

  const submitBinding = async () => {
    if (submittingBinding.value) {
      return;
    }
    if (!/^\d{6}$/.test(bindingCode.value)) {
      Message.warning(translate('mfa.codeRequired'));
      return;
    }
    submittingBinding.value = true;
    try {
      await confirmTotpEnrollment(bindingCode.value);
      Message.success(translate('mfa.bindingSuccess'));
      otpAuthUri.value = '';
      bindingCode.value = '';
      emit('bound');
    } catch {
      Message.error(translate('mfa.bindingFailed'));
    } finally {
      submittingBinding.value = false;
    }
  };

  /** 弹窗内无列表可参照递增序号，以时间戳区分设备名；注册后可在个人中心重命名。 */
  const defaultPasskeyDeviceName = () => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}`;
    return `${translate('mfa.passkeyDefaultName')}-${stamp}`;
  };

  /** 内嵌 Passkey 注册：复用个人中心注册仪式，成功后回到本次操作的验证（服务端重建挑战）。 */
  const submitPasskeyBinding = async () => {
    if (submittingBinding.value) {
      return;
    }
    if (typeof window.PublicKeyCredential !== 'function' || !navigator.credentials?.create) {
      Message.warning(translate('mfa.passkeyUnsupported'));
      return;
    }
    submittingBinding.value = true;
    try {
      const options = await getPasskeyRegistrationOptions();
      const credential = await navigator.credentials.create({ publicKey: browserPublicKeyCreationOptions(options.publicKey) });
      if (!credential || typeof credential !== 'object' || !('response' in credential)) {
        return;
      }
      await registerPasskey(
        passkeyRegistrationProof(credential as WebAuthnRegistrationCredential, options.challengeId, defaultPasskeyDeviceName()),
      );
      Message.success(translate('mfa.passkeyBindingSuccess'));
      emit('bound');
    } catch (error) {
      // 用户取消浏览器仪式（NotAllowedError/AbortError）不算失败：保持弹窗等待重试。
      const errorName = (error as { name?: string })?.name;
      if (errorName !== 'NotAllowedError' && errorName !== 'AbortError') {
        Message.error(translate('mfa.passkeyBindingFailed'));
      }
    } finally {
      submittingBinding.value = false;
    }
  };

  const handleOk = async () => {
    if (props.flow.phase === 'knowledge') {
      submitKnowledge();
      return;
    }
    if (props.flow.phase === 'challenging') {
      if (props.flow.method === 'WEBAUTHN') {
        emit('webauthnVerify');
        return;
      }
      submitVerify();
      return;
    }
    if (props.flow.phase === 'binding') {
      await (bindingPasskey.value ? submitPasskeyBinding() : submitBinding());
      return;
    }
    if (props.flow.phase === 'expired') {
      code.value = '';
      emit('expiredRetry');
      return;
    }
    if (props.flow.phase === 'failed') {
      // 业务失败停留态（0009 T3.1-A）：主按钮为「重新发起」，取消按钮仍可放弃退出。
      emit('failedRetry');
      return;
    }
    if (props.flow.phase === 'conflict') {
      emit('cancel');
    }
  };

  const handleCancel = () => {
    emit('cancel');
  };

  const handleResend = () => {
    if (resendRemaining.value > 0 || props.flow.loading) {
      return;
    }
    emit('resend');
  };

  const handleMethodChange = (method: string) => {
    if (props.flow.loading) {
      return;
    }
    emit('methodChange', method);
  };

  watch(
    () => props.flow.visible,
    (visible) => {
      if (visible) {
        code.value = '';
        bindingCode.value = '';
        startTimer();
        startResendTimer();
      } else {
        stopTimer();
        stopResendTimer();
      }
    },
  );

  watch(
    () => props.flow.challenge?.challengeId,
    () => {
      if (props.flow.visible) {
        code.value = '';
        startTimer();
        startResendTimer();
      }
    },
  );

  watch(
    () => props.flow.phase,
    (phase, previous) => {
      if (phase === 'challenging' && previous !== 'challenging') {
        code.value = '';
        startTimer();
        startResendTimer();
      }
    },
  );

  onUnmounted(() => {
    stopTimer();
    stopResendTimer();
  });
</script>

<style scoped lang="less">
  .mfa-verify {
    padding: 12px 0;
  }

  .mfa-summary {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    margin-bottom: 12px;
    border-radius: 8px;
    background: var(--sp-color-fill-quaternary, rgba(0, 0, 0, 0.04));

    .mfa-summary-label {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }

    .mfa-summary-text {
      color: var(--sp-color-text);
      font-weight: 600;
      line-height: 1.5;
      word-break: break-all;
    }
  }

  .mfa-methods {
    margin-bottom: 10px;
  }

  .mfa-code {
    width: 100%;
  }

  .mfa-tip {
    margin-bottom: 12px;
    color: var(--sp-color-text-secondary);
    line-height: 1.6;
  }

  .mfa-footer {
    display: flex;
    justify-content: space-between;
    min-height: 24px;
    margin-top: 10px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .mfa-countdown-expired {
    color: var(--sp-color-error);
  }

  .webauthn-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    padding: 8px 0 4px;

    .webauthn-hint {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }
  }

  .mfa-error {
    margin-top: 8px;
    color: var(--sp-color-error);
    font-size: 12px;
    line-height: 1.5;
  }

  .qr-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    padding: 12px 0;
  }

  .totp-uri-link {
    font-size: 12px;
  }

  .mfa-binding-hint {
    margin-top: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .passkey-binding {
    padding: 12px 0 4px;
    line-height: 1.6;
  }

  .mfa-terminal {
    display: flex;
    flex-direction: column;
    gap: 16px;
    align-items: center;
    padding: 24px 0;

    .mfa-terminal-text {
      color: var(--sp-color-text-secondary);
    }
  }

  .mfa-failed-text {
    .mfa-failed-hint {
      margin-top: 6px;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }

    .mfa-knowledge-tip {
      margin: 12px 0;
    }

    .mfa-password {
      margin-top: 4px;
    }
  }
</style>
