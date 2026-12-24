<template>
  <OauthStage>
    <div class="oauth-verification-card">
      <SpAlert v-if="!interaction" class="verification-error" type="error" :closable="false" :title="errorMessage" />
      <template v-else>
        <header class="verification-header">
          <span class="verification-icon"><SpIcon name="icon-safe" /></span>
          <h2>安全验证</h2>
          <p v-if="interaction.appName" class="verification-subtitle"> 正在继续 {{ interaction.appName }} 的授权请求 </p>
        </header>

        <SpARadioGroup
          v-if="methodSwitchVisible"
          v-model:value="activeMethod"
          class="verification-methods"
          option-type="button"
          :disabled="verifying || switching"
          @change="handleMethodChange"
        >
          <SpARadioButton v-for="item in methods" :key="item" :value="item">{{ methodLabel(item) }}</SpARadioButton>
        </SpARadioGroup>

        <p class="verification-hint">{{ hint }}</p>

        <section v-if="enrollmentRequired" class="verification-enrollment" aria-label="绑定身份验证器">
          <SpAQRCode
            v-if="enrollmentOtpAuthUri"
            class="verification-enrollment-qr"
            :value="enrollmentOtpAuthUri"
            :size="180"
            :bordered="false"
            :margin-size="1"
            error-level="M"
            color="#1d2129"
            bg-color="#ffffff"
            aria-label="身份验证器绑定二维码"
          />
          <p v-else-if="enrollmentQrLoading" class="verification-enrollment-tip">正在获取身份验证器绑定二维码…</p>
          <template v-else-if="enrollmentQrError">
            <SpAlert class="verification-enrollment-error" type="error" :title="enrollmentQrError" />
            <SpAButton class="verification-enrollment-retry" size="large" block @click="retryEnrollmentQrCode"> 重新获取二维码 </SpAButton>
          </template>
          <p class="verification-enrollment-tip">
            当前账号尚未绑定身份验证器。请用验证器 App 扫描二维码，再输入它生成的 6 位动态码完成绑定。
          </p>
        </section>

        <section v-if="groupViews.length > 0" class="verification-groups" aria-label="执行组状态">
          <div v-for="group in groupViews" :key="group.groupKey" class="verification-group">
            <span class="verification-group-key" :title="group.groupKey">{{ group.groupTitle }}</span>
            <span class="verification-group-status" :style="{ color: group.color, background: group.background }">{{ group.label }}</span>
            <span v-if="group.memberTitle" class="verification-group-meta">当前：{{ group.memberTitle }}</span>
            <span v-if="group.skipReason" class="verification-group-meta">原因：{{ group.skipReason }}</span>
            <span v-if="group.attemptCount !== undefined" class="verification-group-meta">尝试 {{ group.attemptCount }} 次</span>
            <span v-if="group.definitionVersion" class="verification-group-meta">
              v{{ group.definitionVersion }}
              <template v-if="group.definitionHash">· {{ group.definitionHash.slice(0, 12) }}</template>
            </span>
          </div>
        </section>

        <SpAButton
          v-if="isPasskeyVerification"
          class="verification-submit-btn"
          type="primary"
          size="large"
          block
          :loading="verifying"
          @click="handlePasskeyVerify"
        >
          使用 Passkey 验证
        </SpAButton>

        <SpAForm v-else :model="formData" layout="vertical" size="large" @finish="handleVerify">
          <SpAFormItem :label="proofLabel" name="code" :rules="proofRules">
            <SpAInputOTP
              v-if="!isRecoveryCode"
              v-model:value="formData.code"
              class="verification-input"
              :length="6"
              input-mode="numeric"
              autocomplete="one-time-code"
            />
            <SpAInput
              v-else
              v-model:value="formData.code"
              autocomplete="off"
              :placeholder="proofPlaceholder"
              class="verification-input"
              :max-length="19"
            >
              <template #prefix><SpIcon name="icon-safe" /></template>
            </SpAInput>
          </SpAFormItem>
          <SpAFormItem class="submit-form-item">
            <SpAButton class="verification-submit-btn" type="primary" size="large" html-type="submit" :loading="verifying" block>
              {{ enrollmentRequired ? '绑定并继续' : '验证并继续' }}
            </SpAButton>
          </SpAFormItem>
        </SpAForm>

        <button
          v-if="canResend"
          class="verification-resend"
          type="button"
          :disabled="resending || resendCooldown > 0"
          @click="handleResend"
        >
          {{ resendText }}
        </button>

        <SpAlert v-if="errorMessage" class="verification-error" type="error" :closable="false" :title="errorMessage" />
        <p v-if="isRecoveryCode" class="verification-tip"> 恢复码为一次性凭据，验证成功后该码即失效；也可改用已绑定的其他验证方式。 </p>
      </template>
    </div>
  </OauthStage>
</template>

<script lang="ts" setup>
  import {
    assertAuthorizationInteractionTenant,
    completePasskeyVerification,
    getAuthorizationInteraction,
    getAuthorizationTotpEnrollment,
    navigateToAuthorizationResult,
    normalizeVerificationMethods,
    readSparkIamInteractionParameters,
    describeAuthorizationInteractionError,
    attemptInteractionRecovery,
    clearRecentInteractionRecoveryAttempt,
    resumeWithCommand,
    verificationProofKind,
    type AuthorizationInteractionResult,
    type AuthorizationInteractionView,
  } from '@/utils/oauth-interaction';
  import { getOAuthProtocolErrorCode } from '@/utils/oauth-protocol-error';
  import { isOtpAuthUri } from '@/utils/qr-code';
  import type { Rule as FieldRule } from 'antdv-next';
  import { flowGroupViews } from '@/utils/flow-group-status';

  const route = useRoute();
  const formData = ref({ code: '' });
  const verifying = ref(false);
  const resending = ref(false);
  const switching = ref(false);
  const resendCooldown = ref(0);
  const errorMessage = ref('');
  const interaction = ref<AuthorizationInteractionView | null>(null);
  const enrollmentOtpAuthUri = ref('');
  let resendTimer: number | undefined;
  const enrollmentQrLoading = ref(false);
  const enrollmentQrError = ref('');

  const methods = computed(() =>
    normalizeVerificationMethods(interaction.value?.verificationMethods, interaction.value?.verificationMethod),
  );
  const groupViews = computed(() => flowGroupViews(interaction.value?.flowGroups));
  const activeMethod = ref('');
  /**
   * 是否展示方法切换器。
   *
   * <p>服务端在挑战公开属性里显式下发 `userChoiceAllowed`（决策 D7）；只有明确为 true
   * 且存在多个可用方法时才允许切换，缺失时按"禁止切换"处理，避免把缺失当成允许。</p>
   */
  const methodSwitchVisible = computed(
    () => methods.value.length > 1 && interaction.value?.verificationPublicAttributes?.userChoiceAllowed === true,
  );
  const isRecoveryCode = computed(() => activeMethod.value === 'RECOVERY_CODE');
  const isPasskeyVerification = computed(() => activeMethod.value === 'WEBAUTHN');
  /**
   * 本次交互是否要求先完成凭据绑定。
   *
   * <p>完全由服务端挑战数据驱动：只有服务端显式下发 {@code verificationEnrollmentRequired}
   * 且提供合法 otpauth URI 时才渲染二维码，缺失时按普通附加验证处理。
   *
   * <p>二维码由 AntDV 组件在浏览器本地生成，otpauth URI 不会发送到第三方渲染服务。</p>
   */
  const enrollmentRequired = computed(() => interaction.value?.verificationEnrollmentRequired === true);
  const canResend = computed(() => activeMethod.value === 'SMS_OTP' && interaction.value?.verificationResendAvailable === true);
  const proofLabel = computed(() => (isRecoveryCode.value ? '恢复码' : '验证码'));
  const proofPlaceholder = computed(() => (isRecoveryCode.value ? '请输入 XXXXX-XXXXX-XXXXX' : '请输入验证码'));
  const proofRules = computed<FieldRule[]>(() =>
    isRecoveryCode.value
      ? [
          { required: true, message: '请输入恢复码' },
          { match: /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/i, message: '恢复码格式不正确' },
        ]
      : [
          { required: true, message: '请输入验证码' },
          { match: /^\d{6}$/, message: '验证码为 6 位数字' },
        ],
  );
  const hint = computed(() => {
    if (isPasskeyVerification.value) return '请使用已绑定的 Passkey 完成第二因素验证';
    if (isRecoveryCode.value) return '请输入此前保存的一次性恢复码';
    if (enrollmentRequired.value) return '扫码绑定身份验证器，并输入动态码完成本次登录';
    if (activeMethod.value === 'SMS_OTP') {
      return interaction.value?.verificationMaskedTarget
        ? `验证码已发送至 ${interaction.value.verificationMaskedTarget}`
        : '请输入短信验证码';
    }
    return '请输入身份验证器中的动态验证码';
  });
  const resendText = computed(() => {
    if (resendCooldown.value > 0) return `${resendCooldown.value}s 后可重新发送`;
    return resending.value ? '正在发送…' : '重新发送验证码';
  });

  const methodLabel = (method: string): string => {
    if (method === 'TOTP') return '身份验证器';
    if (method === 'SMS_OTP') return '短信验证';
    if (method === 'RECOVERY_CODE') return '恢复码';
    if (method === 'WEBAUTHN') return 'Passkey 安全密钥';
    return method;
  };

  const startResendCooldown = (seconds: number) => {
    if (resendTimer !== undefined) {
      window.clearInterval(resendTimer);
      resendTimer = undefined;
    }
    resendCooldown.value = Math.max(0, Math.ceil(seconds));
    if (resendCooldown.value === 0) return;
    resendTimer = window.setInterval(() => {
      resendCooldown.value -= 1;
      if (resendCooldown.value <= 0 && resendTimer !== undefined) {
        window.clearInterval(resendTimer);
        resendTimer = undefined;
      }
    }, 1000);
  };

  /**
   * 把服务端下发的一次性绑定材料渲染为本地二维码。
   *
   * <p>绑定材料不随交互展示模型下发：只有服务端显式声明 `verificationEnrollmentRequired` 时，
   * 才携带 CSRF 令牌单独读取，读取结果只在浏览器本地渲染。读取失败必须显式提供重试；
   * 首次绑定没有二维码时用户无法继续，不能静默降级。</p>
   */
  const renderEnrollmentQrCode = async (data: AuthorizationInteractionView) => {
    enrollmentOtpAuthUri.value = '';
    enrollmentQrError.value = '';
    if (data.verificationEnrollmentRequired !== true) return;
    enrollmentQrLoading.value = true;
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const enrollment = await getAuthorizationTotpEnrollment(parameters);
      if (!isOtpAuthUri(enrollment?.otpAuthUri)) {
        enrollmentQrError.value = '绑定二维码数据无效，请重新获取';
        return;
      }
      enrollmentOtpAuthUri.value = enrollment.otpAuthUri;
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) return;
      enrollmentOtpAuthUri.value = '';
      enrollmentQrError.value = '绑定二维码获取失败，请重新获取';
    } finally {
      enrollmentQrLoading.value = false;
    }
  };

  const retryEnrollmentQrCode = () => {
    if (interaction.value && !enrollmentQrLoading.value) {
      renderEnrollmentQrCode(interaction.value);
    }
  };

  const applyInteraction = async (data: AuthorizationInteractionView) => {
    interaction.value = data;
    activeMethod.value = normalizeVerificationMethods(data.verificationMethods, data.verificationMethod)[0] || '';
    await renderEnrollmentQrCode(data);
    if (activeMethod.value === 'SMS_OTP' && data.verificationResendAvailable === true) {
      startResendCooldown(data.verificationResendAfterSeconds ?? 60);
    }
  };

  const loadInteraction = async () => {
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const data = await getAuthorizationInteraction(parameters.interactionId);
      assertAuthorizationInteractionTenant(data, String(route.params.tenant));
      clearRecentInteractionRecoveryAttempt();
      await applyInteraction(data);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '授权交互已失效，请重新登录');
    }
  };

  const handleVerify = async () => {
    if (!interaction.value) return;
    verifying.value = true;
    errorMessage.value = '';
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const method = activeMethod.value || 'TOTP';
      const result = await resumeWithCommand<AuthorizationInteractionResult>(parameters, {
        type: 'verification.complete',
        method: method as 'TOTP' | 'SMS_OTP' | 'RECOVERY_CODE' | 'WEBAUTHN',
        proof: {
          kind: verificationProofKind(method) as 'otp' | 'recovery_code',
          value: formData.value.code.trim(),
        },
      });
      navigateToAuthorizationResult(result, parameters);
    } catch (error) {
      if (getOAuthProtocolErrorCode(error) === 'verification_enrollment_required') {
        // 业务侧可在应用附加验证策略里配置引导文案与跳转目标（决策 D5）。
        const guidance = interaction.value?.verificationEnrollmentGuidance;
        errorMessage.value = guidance?.message || '当前账号尚未绑定该附加验证方式，请在登录后到「安全设置」中完成绑定';
        return;
      }
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '验证码校验失败，请重试');
    } finally {
      verifying.value = false;
      formData.value = { code: '' };
    }
  };

  const handleMethodChange = async (event: { target: { value?: string | number | boolean } }) => {
    const method = String(event.target.value ?? activeMethod.value);
    if (!interaction.value || method === interaction.value.verificationMethod) return;
    switching.value = true;
    errorMessage.value = '';
    formData.value = { code: '' };
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const result = await resumeWithCommand<AuthorizationInteractionResult | AuthorizationInteractionView>(parameters, {
        type: 'verification.begin',
        method,
      });
      // 服务端在切换方法后重新签发挑战；返回交互状态时刷新展示，返回授权结果时直接跳转。
      if (result && typeof result === 'object' && 'type' in result && typeof result.type === 'string') {
        navigateToAuthorizationResult(result as AuthorizationInteractionResult, parameters);
        return;
      }
      await loadInteraction();
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '暂时无法切换到该验证方式，请重试');
      activeMethod.value =
        normalizeVerificationMethods(interaction.value?.verificationMethods, interaction.value?.verificationMethod)[0] ||
        activeMethod.value;
    } finally {
      switching.value = false;
    }
  };

  /**
   * 使用服务端下发的主体绑定挑战完成 WebAuthn 第二因素验证。
   *
   * <p>不进入发现式登录流程：缺少 challengeId 或 options 时直接报错，避免退化为第一因素认证。</p>
   */
  const handlePasskeyVerify = async () => {
    if (!interaction.value) return;
    verifying.value = true;
    errorMessage.value = '';
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const command = await completePasskeyVerification(interaction.value.verificationPublicAttributes);
      const result = await resumeWithCommand<AuthorizationInteractionResult>(parameters, command);
      navigateToAuthorizationResult(result, parameters);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, 'Passkey 验证未完成，请重试');
    } finally {
      verifying.value = false;
    }
  };

  const handleResend = async () => {
    if (!interaction.value || !canResend.value || resendCooldown.value > 0) return;
    resending.value = true;
    errorMessage.value = '';
    try {
      const parameters = readSparkIamInteractionParameters(route.query);
      const result = await resumeWithCommand<AuthorizationInteractionResult>(parameters, {
        type: 'verification.resend',
        method: 'SMS_OTP',
      });
      startResendCooldown(result.verification_resend_after_seconds ?? interaction.value.verificationResendAfterSeconds ?? 60);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '验证码发送失败，请稍后重试');
    } finally {
      resending.value = false;
    }
  };

  onMounted(loadInteraction);
  onBeforeUnmount(() => {
    if (resendTimer !== undefined) {
      window.clearInterval(resendTimer);
    }
    formData.value = { code: '' };
    errorMessage.value = '';
  });
</script>

<style lang="less" scoped>
  .oauth-verification-card {
    width: min(100%, 452px);
    padding: 38px 36px 30px;
    margin: 0 auto;
    box-sizing: border-box;
    border: 1px solid var(--oauth-surface-border);
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
    box-shadow: var(--oauth-card-shadow);
    color: var(--oauth-text-heading);
    animation: verification-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes verification-card-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  .verification-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    margin-bottom: 22px;
  }

  .verification-icon {
    display: grid;
    width: 56px;
    height: 56px;
    place-items: center;
    border-radius: 16px;
    background: linear-gradient(145deg, #e4eeff, #cbd9ff);
    color: var(--oauth-primary);
    font-size: 26px;
  }

  .verification-header h2 {
    margin: 0;
    color: var(--oauth-text-heading);
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.015em;
  }

  .verification-subtitle {
    margin: 0;
    color: var(--oauth-text-body);
    font-size: 15px;
  }

  .verification-methods {
    display: flex;
    justify-content: center;
    margin-bottom: 16px;
  }

  .verification-hint {
    margin: 0 0 20px;
    color: var(--oauth-text-body);
    font-size: 15px;
    text-align: center;
  }

  .verification-groups {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0 0 20px;
  }

  .verification-enrollment {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    margin: 0 0 20px;
  }

  .verification-enrollment-qr {
    width: 180px;
    height: 180px;
    padding: 8px;
    border: 1px solid var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    background: #fff;
  }

  .verification-enrollment-tip {
    margin: 0;
    color: var(--oauth-text-secondary);
    font-size: 13px;
    line-height: 1.6;
    text-align: center;
  }

  .verification-enrollment-error {
    width: 100%;
  }

  .verification-enrollment-retry {
    width: 100%;
  }

  .verification-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border: 1px solid var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    font-size: 13px;
  }

  .verification-group-key {
    color: var(--oauth-text-body);
    font-weight: 600;
    word-break: break-all;
  }

  .verification-group-status {
    padding: 1px 8px;
    border-radius: 999px;
    font-weight: 600;
  }

  .verification-group-meta {
    color: var(--oauth-text-secondary);
    word-break: break-all;
  }

  .submit-form-item {
    margin-bottom: 0;
  }

  .verification-submit-btn {
    height: 46px;
    border: 0;
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
    font-weight: 600;
    letter-spacing: 0.1em;
  }

  .verification-resend {
    display: block;
    margin: 12px auto 0;
    padding: 6px 14px;
    border: 0;
    background: none;
    color: var(--oauth-accent-link);
    font-size: 14px;
    cursor: pointer;

    &:disabled {
      color: var(--oauth-text-secondary);
      cursor: default;
    }
  }

  :root[data-theme='dark'] .verification-icon {
    background: rgba(17, 107, 251, 0.18);
  }

  .verification-error {
    margin-top: 16px;
    border-radius: var(--oauth-input-radius);
  }

  .verification-tip {
    margin: 14px 0 0;
    color: var(--oauth-text-secondary);
    font-size: 13px;
    line-height: 1.6;
    text-align: center;
  }
</style>
