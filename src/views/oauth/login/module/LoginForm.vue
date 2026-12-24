<template>
  <div class="authorization-login-form" :class="{ 'master-auth-form': masterTenant }">
    <SpASpin :spinning="Boolean(configLoading)" class="form-spin">
      <template v-if="interactionUnavailable">
        <SessionStateCard
          variant="warn"
          title="登录请求无法继续"
          :message="`${errorMessage} 请返回发起登录的应用，重新发起登录。`"
          :show-action="canReturnToPreviousPage"
          action-text="返回上一页"
          :secondary-text="copiedInteractionDiagnostics ? '排查信息已复制' : '复制排查信息'"
          @action="returnToPreviousPage"
          @secondary="copyInteractionDiagnostics"
        />
      </template>

      <template v-else>
        <header v-if="masterTenant" class="form-header">
          <h1>欢迎回来</h1>
          <p>登录以继续访问 {{ appName || '授权应用' }}</p>
        </header>

        <div class="application-field">
          <label>正在访问</label>
          <div class="app-box">
            <SpIcon name="icon-apps" />
            <span>{{ appName || '正在加载应用信息' }}</span>
            <span class="app-state"><i></i>安全</span>
          </div>
        </div>

        <SpAForm
          v-if="passwordLoginEnabled"
          :model="formData"
          layout="horizontal"
          :wrapper-col="{ span: 24 }"
          size="large"
          @finish="handleLogin"
        >
          <SpAFormItem
            class="login-form-item"
            :name="usernameField"
            :rules="[{ required: true, message: '请输入账号' }]"
            :validate-trigger="[]"
          >
            <SpAInput
              v-model:value="formData[usernameField]"
              autofocus
              autocomplete="username webauthn"
              aria-label="账号"
              placeholder="请输入账号"
              class="form-input"
            >
              <template #prefix><SpIcon name="icon-user" /></template>
            </SpAInput>
          </SpAFormItem>

          <SpAFormItem v-if="!masterTenant && interactionView?.rememberMeEnabled" class="remember-item">
            <SpACheckbox v-model:checked="formData.rememberMe">记住我</SpACheckbox>
          </SpAFormItem>

          <SpAFormItem
            class="login-form-item"
            :name="passwordField"
            :rules="[{ required: true, message: '请输入密码' }]"
            :validate-trigger="[]"
          >
            <SpAInputPassword
              v-model:value="formData[passwordField]"
              autocomplete="current-password"
              aria-label="密码"
              placeholder="请输入密码"
              class="form-input"
            >
              <template #prefix><SpIcon name="icon-lock" /></template>
            </SpAInputPassword>
          </SpAFormItem>

          <SpAFormItem class="submit-form-item">
            <SpAButton class="login-submit-btn" size="large" type="primary" html-type="submit" :loading="Boolean(loading)">登录</SpAButton>
          </SpAFormItem>

          <div v-if="interactionView?.registrationEnabled || interactionView?.passwordResetEnabled" class="login-links">
            <router-link
              v-if="interactionView?.registrationEnabled"
              :to="{ name: 'TenantAuthRegister', params: { tenant: route.params.tenant }, query: interactionQuery }"
              >注册账号</router-link
            >
            <router-link
              v-if="interactionView?.passwordResetEnabled"
              :to="{ name: 'TenantAuthForgotPassword', params: { tenant: route.params.tenant }, query: interactionQuery }"
              >忘记密码</router-link
            >
          </div>
        </SpAForm>

        <SpAlert
          v-else-if="!configLoading && socialProviders.length === 0 && !passkeyLoginEnabled"
          type="warning"
          class="login-error-alert"
          title="当前租户未启用可用的登录方式"
        />

        <SpAlert v-if="errorMessage" type="error" class="login-error-alert" :closable="true" @close="errorMessage = ''">
          <template #title>
            <span>{{ errorMessage }}</span>
            <a v-if="enrollmentGuidanceUrl" class="login-guidance-link" :href="enrollmentGuidanceUrl">前往安全设置</a>
          </template>
        </SpAlert>

        <div v-if="passkeyAsPrimary" class="primary-passkey-section">
          <SpAButton class="primary-passkey-button" size="large" :loading="Boolean(loading)" @click="handlePasskeyLogin">
            <SpIcon name="icon-unlock" />
            使用 Passkey 登录
          </SpAButton>
        </div>

        <div v-if="alternativeLoginMethods.length" class="alternative-login-section">
          <div class="alternative-login-title"><span>其他登录方式</span></div>
          <div class="alternative-login-options">
            <SpAButton
              v-if="passwordLoginEnabled && passkeyLoginEnabled"
              class="alternative-login-button"
              :loading="Boolean(loading)"
              @click="handlePasskeyLogin"
            >
              <SpIcon name="icon-unlock" />
              Passkey 登录
            </SpAButton>
            <SpAButton
              v-for="provider in socialProviders"
              :key="provider.providerId"
              class="alternative-login-button"
              :loading="socialLoadingProvider === provider.providerId"
              @click="handleSocialLogin(provider.providerId)"
            >
              <SocialProviderIcon :provider-id="provider.providerId" :display-name="provider.displayName" />
              {{ provider.displayName }}{{ masterTenant ? ' 登录' : '' }}
            </SpAButton>
          </div>
        </div>
      </template>
    </SpASpin>
  </div>
</template>

<script lang="ts" setup>
  import { httpClient } from '@sparkzxl/ui-components';
  import {
    assertAuthorizationInteractionTenant,
    navigateToAuthorizationResult,
    getAuthorizationInteraction,
    postAuthorizationInteraction,
    readSparkIamInteractionParameters,
    attemptInteractionRecovery,
    interactionNavigationQuery,
    describeAuthorizationInteractionError,
    describePasskeyError,
    beginPasskeyAuthentication,
    isConditionalMediationAvailable,
    clearRecentInteractionRecoveryAttempt,
    type AuthorizationInteractionResult,
    type AuthorizationInteractionView,
    resumeWithCommand,
  } from '@/utils/oauth-interaction';
  import { getOAuthProtocolErrorCode } from '@/utils/oauth-protocol-error';
  import { useClipboard } from '@vueuse/core';
  import SocialProviderIcon from './SocialProviderIcon.vue';
  import SessionStateCard from './SessionStateCard.vue';

  defineProps<{
    appName: string;
    masterTenant?: boolean;
  }>();

  const emit = defineEmits<{
    (e: 'appLoaded', appName: string): void;
  }>();

  const route = useRoute();
  const sparkIamInteraction = computed(() => readSparkIamInteractionParameters(route.query));
  /** 登录 / 注册 / 找回密码之间透传授权交互参数，避免往返后交互上下文丢失。 */
  const interactionQuery = computed(() => interactionNavigationQuery(route.query));
  const configLoading = ref(true);

  const loading = ref(false);
  const errorMessage = ref('');
  const copiedInteractionDiagnostics = ref(false);
  const { copy: copyToClipboard } = useClipboard({ legacy: true });
  /** 未绑定附加验证时的业务引导跳转目标（决策 D5，来自应用附加验证策略）。 */
  const enrollmentGuidanceUrl = ref('');
  /** 业务侧未配置引导时的默认文案。 */
  const DEFAULT_ENROLLMENT_GUIDANCE = '当前账号尚未绑定该附加验证方式，请在登录后到「安全设置」中完成绑定';
  const interactionView = ref<AuthorizationInteractionView>();

  /**
   * 渲染"未绑定附加验证"引导：优先使用业务侧配置（策略 → 交互视图），否则回退默认文案。
   *
   * <p>框架只返回协议错误码，产品文案与跳转目标属于业务职责。引导是应用策略级静态配置，
   * 直接复用页面加载时已通过租户断言的交互视图，不再重拉一次交互。</p>
   */
  const showEnrollmentGuidance = () => {
    errorMessage.value = DEFAULT_ENROLLMENT_GUIDANCE;
    /** A-22：引导地址只接受站内路径或显式 HTTP(S)，拒绝协议相对（//）与伪协议。 */
    const isSafeGuidanceUrl = (url: string): boolean => {
      if (url.startsWith('/') && !url.startsWith('//')) return true;
      return /^https:\/\/[^\s]+$/i.test(url) || /^http:\/\/[^\s]+$/i.test(url);
    };

    enrollmentGuidanceUrl.value = '';
    const guidance = interactionView.value?.verificationEnrollmentGuidance;
    if (guidance?.message) {
      errorMessage.value = guidance.message;
    }
    if (guidance?.url && isSafeGuidanceUrl(guidance.url)) {
      enrollmentGuidanceUrl.value = guidance.url;
    }
  };
  const socialLoadingProvider = ref('');
  const interactionUnavailable = computed(() => !configLoading.value && !interactionView.value && Boolean(errorMessage.value));
  const canReturnToPreviousPage = computed(() => window.history.length > 1);
  const formData = ref<Record<string, any>>({ username: '', password: '', rememberMe: false });
  const usernameField = 'username';
  const passwordField = 'password';
  const socialProviders = computed(() => {
    const methods = interactionView.value?.enabledLoginMethods || '';
    return methods.split(',').some((method) => method.trim().toLowerCase() === 'social')
      ? interactionView.value?.socialProviders || []
      : [];
  });
  const passwordLoginEnabled = computed(() =>
    (interactionView.value?.enabledLoginMethods || '').split(',').some((method) => method.trim().toLowerCase() === 'password'),
  );
  const passkeyLoginEnabled = computed(() =>
    (interactionView.value?.enabledLoginMethods || '').split(',').some((method) => method.trim().toLowerCase() === 'passkey'),
  );
  /** 密码禁用时 Passkey 升格为唯一主动方式，不再并入「其他登录方式」。 */
  const passkeyAsPrimary = computed(() => passkeyLoginEnabled.value && !passwordLoginEnabled.value);
  /** 与密码并列的次级方式：密码启用时的 Passkey 入口，以及社交登录。 */
  const alternativeLoginMethods = computed(() => [
    ...(passwordLoginEnabled.value && passkeyLoginEnabled.value ? ['passkey'] : []),
    ...socialProviders.value,
  ]);

  let conditionalAbort: AbortController | undefined;

  const stopConditionalPasskey = () => {
    conditionalAbort?.abort();
    conditionalAbort = undefined;
  };

  // social_bind_required 只通过此查询参数到达（社交回调失败后 302 回登录页），
  // 不会出现在 AuthorizationInteractionResult.type 中。
  const socialResult = computed(() => (typeof route.query.social_result === 'string' ? route.query.social_result : ''));

  const returnToPreviousPage = () => {
    if (canReturnToPreviousPage.value) window.history.back();
  };

  const copyInteractionDiagnostics = async () => {
    const diagnostics = [
      `path=${window.location.pathname}`,
      'error=interaction_unavailable',
      `has_interaction_id=${Boolean(route.query.interaction_id)}`,
      `has_csrf_token=${Boolean(route.query.csrf_token)}`,
      `time=${new Date().toISOString()}`,
    ].join('\n');
    try {
      await copyToClipboard(diagnostics);
      copiedInteractionDiagnostics.value = true;
      window.setTimeout(() => {
        copiedInteractionDiagnostics.value = false;
      }, 2000);
    } catch {
      copiedInteractionDiagnostics.value = false;
    }
  };

  const completeSocialLogin = async () => {
    switch (socialResult.value) {
      case '':
        return;
      case 'authenticated': {
        loading.value = true;
        try {
          const interaction = sparkIamInteraction.value;
          const result = await postAuthorizationInteraction<AuthorizationInteractionResult>('/oauth/interactions/resume', {
            interactionId: interaction.interactionId,
            csrfToken: interaction.csrfToken,
            consent: false,
          });
          navigateToAuthorizationResult(result, interaction);
        } catch (error) {
          if (getOAuthProtocolErrorCode(error) === 'verification_enrollment_required') {
            showEnrollmentGuidance();
            return;
          }
          if (attemptInteractionRecovery(error, route.query)) {
            return;
          }
          errorMessage.value = describeAuthorizationInteractionError(error, '登录状态未能继续，请重新发起登录');
        } finally {
          loading.value = false;
        }
        return;
      }
      case 'canceled':
        errorMessage.value = '第三方登录已取消，请选择其他登录方式或重试';
        return;
      case 'social_bind_required':
        errorMessage.value = '该第三方账号尚未绑定当前租户账号，请使用其他方式登录';
        return;
      case 'failed':
        errorMessage.value = '第三方登录未完成，请稍后重试';
        return;
      default:
        errorMessage.value = '第三方登录状态无效，请重新发起登录';
    }
  };

  const fetchOAuthConfig = async () => {
    configLoading.value = true;
    try {
      const interaction = sparkIamInteraction.value;
      const data = await getAuthorizationInteraction(interaction.interactionId);
      assertAuthorizationInteractionTenant(data, String(route.params.tenant));
      clearRecentInteractionRecoveryAttempt();
      interactionView.value = data;
      formData.value = { username: '', password: '', rememberMe: false };
      if (data.appName) {
        emit('appLoaded', data.appName);
      }
      await completeSocialLogin();
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      if (!errorMessage.value) {
        errorMessage.value = describeAuthorizationInteractionError(error, '获取配置失败，请稍后重试');
      }
    } finally {
      configLoading.value = false;
    }
  };

  const handleSocialLogin = async (providerId: string) => {
    socialLoadingProvider.value = providerId;
    errorMessage.value = '';
    try {
      const interaction = sparkIamInteraction.value;
      const result = await httpClient.postNoAuth<AuthorizationInteractionResult>({
        url: '/oauth/interactions/social/authorize',
        data: {
          interactionId: interaction.interactionId,
          csrfToken: interaction.csrfToken,
          providerId,
        },
      });
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '第三方登录失败，请重试');
    } finally {
      socialLoadingProvider.value = '';
    }
  };

  const handleLogin = async () => {
    if (!passwordLoginEnabled.value) {
      errorMessage.value = '当前租户未启用密码登录';
      return;
    }

    loading.value = true;
    errorMessage.value = '';
    try {
      const interaction = sparkIamInteraction.value;
      // 用户改用密码登录：中断后台条件式 Passkey 请求，避免浏览器继续展示自动填充。
      stopConditionalPasskey();
      const result = await resumeWithCommand<AuthorizationInteractionResult>(interaction, {
        type: 'authentication.complete',
        method: 'PASSWORD',
        proof: {
          kind: 'password',
          username: formData.value.username,
          password: formData.value.password,
        },
      });
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      if (getOAuthProtocolErrorCode(error) === 'verification_enrollment_required') {
        showEnrollmentGuidance();
        return;
      }
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '登录失败，请重试');
    } finally {
      formData.value.password = '';
      loading.value = false;
    }
  };

  const handlePasskeyLogin = async () => {
    if (!passkeyLoginEnabled.value || loading.value) {
      return;
    }
    stopConditionalPasskey();
    loading.value = true;
    errorMessage.value = '';
    try {
      const interaction = sparkIamInteraction.value;
      const command = await beginPasskeyAuthentication(interaction);
      const result = await resumeWithCommand<AuthorizationInteractionResult>(interaction, command);
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describePasskeyError(error);
    } finally {
      loading.value = false;
    }
  };

  /**
   * 条件式 UI（决策 D6）：账号输入框已声明 `autocomplete="username webauthn"`，
   * 这里在后台发起一次 `mediation: 'conditional'` 的断言请求，让浏览器把已保存的 Passkey
   * 内联展示在输入框下方。用户改用密码或点击按钮时中断该请求并静默忽略取消，
   * 不影响其它登录方式。密码登录禁用时不渲染账号输入框，条件式 UI 自然退化为
   * 显式「使用 Passkey 登录」按钮，这是可接受的降级路径。
   */
  const startConditionalPasskey = async () => {
    if (!passkeyLoginEnabled.value || !interactionView.value) {
      return;
    }
    if (!(await isConditionalMediationAvailable())) {
      return;
    }
    stopConditionalPasskey();
    const controller = new AbortController();
    conditionalAbort = controller;
    try {
      const interaction = sparkIamInteraction.value;
      const command = await beginPasskeyAuthentication(interaction, {
        conditional: true,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      const result = await resumeWithCommand<AuthorizationInteractionResult>(interaction, command);
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      // 条件式 UI 的取消/失败都属于"未选择 Passkey"的正常路径：不打断用户，按钮仍可用。
      if (getOAuthProtocolErrorCode(error) !== 'webauthn_conditional_dismissed') {
        console.debug('[oauth] conditional passkey unavailable', error);
      }
    } finally {
      if (conditionalAbort === controller) {
        conditionalAbort = undefined;
      }
    }
  };

  onMounted(async () => {
    await fetchOAuthConfig();
    startConditionalPasskey();
  });
  onBeforeUnmount(() => {
    stopConditionalPasskey();
    formData.value = { username: '', password: '', rememberMe: false };
    errorMessage.value = '';
    socialLoadingProvider.value = '';
  });
</script>

<style lang="less" scoped>
  .authorization-login-form,
  .form-spin {
    width: 100%;
  }

  .application-field {
    margin-bottom: 24px;
  }

  .master-auth-form .form-header {
    margin-bottom: 24px;
  }

  .master-auth-form .form-header h1 {
    margin: 0;
    color: var(--oauth-text-heading);
    font-size: 27px;
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 34px;
  }

  .master-auth-form .form-header p {
    margin: 5px 0 0;
    color: var(--oauth-text-body);
    font-size: 13px;
    line-height: 20px;
  }

  .master-auth-form .application-field {
    margin-bottom: 20px;
  }

  .application-field label {
    display: inline-block;
    margin-bottom: 8px;
    color: var(--oauth-text-label);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .app-box {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 48px;
    padding: 0 14px;
    overflow: hidden;
    border: 1px solid var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-input-bg);
    color: var(--oauth-text-heading);
    font-size: 13px;
  }

  .app-box > span:not(.app-state) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-box :deep(.anticon) {
    flex: none;
    color: var(--oauth-primary);
    font-size: 17px;
  }

  .app-state {
    display: flex;
    flex: none;
    align-items: center;
    gap: 5px;
    margin-left: auto;
    color: #12b76a;
    font-size: 12px;

    i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #12b76a;
      box-shadow: 0 0 0 3px rgba(18, 183, 106, 0.15);
    }
  }

  .form-input {
    width: 100%;
    height: 48px;
    border-radius: 12px;
  }

  .submit-form-item {
    margin-bottom: 0;
  }

  .login-links {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 12px;
    font-size: 13px;
  }

  .login-submit-btn {
    width: 100%;
    height: 48px;
    margin-top: 8px;
    border: 0;
    border-radius: 12px;
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.1em;
  }

  .primary-passkey-section {
    margin-top: 4px;
  }

  .primary-passkey-button {
    width: 100%;
    height: 46px;
    border-color: var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    color: var(--oauth-text-label);
    font-size: 15px;
    font-weight: 600;
  }

  .alternative-login-section {
    margin-top: 24px;
  }

  .alternative-login-title {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 16px;
    color: var(--oauth-text-secondary);
    font-size: 13px;
  }

  .alternative-login-title::before,
  .alternative-login-title::after {
    flex: 1;
    height: 1px;
    background: var(--oauth-divider);
    content: '';
  }

  .alternative-login-options {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .alternative-login-button {
    height: 42px;
    border-color: var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 13.5px;
    font-weight: 500;
    gap: 8px;
    transition:
      border-color 0.16s,
      background-color 0.16s,
      transform 0.16s,
      box-shadow 0.16s;

    &:hover {
      border-color: var(--oauth-social-hover-border);
      background: var(--oauth-social-hover-bg);
      transform: translateY(-1px);
      box-shadow: var(--oauth-social-hover-shadow);
    }
  }

  .login-error-alert {
    margin-top: 16px;
    border-radius: var(--oauth-input-radius);
  }

  @media (max-width: 480px) {
    .alternative-login-options {
      grid-template-columns: 1fr;
    }
  }
</style>
