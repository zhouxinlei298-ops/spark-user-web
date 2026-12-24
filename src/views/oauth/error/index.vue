<template>
  <OauthStage :appearance-tenant="tenant">
    <div class="login-card">
      <header class="oauth-error-header">
        <span class="oauth-error-icon"><SpIcon name="icon-exclamation-circle" /></span>
        <h2>{{ errorCopy.title }}</h2>
        <p>{{ errorCopy.message }}</p>
      </header>

      <ul class="oauth-error-hints">
        <li v-for="hint in errorCopy.hints" :key="hint">
          <SpIcon name="icon-exclamation-circle" />
          <span>{{ hint }}</span>
        </li>
      </ul>

      <SpAButton v-if="canReturnToApplication" class="oauth-error-primary" type="primary" size="large" block @click="returnToApplication">
        {{ errorCopy.actionText }}
      </SpAButton>

      <SpAlert v-if="recentInteractionRecovery" type="warning" title="已停止自动返回旧认证页；请回到发起登录的应用重新发起登录。" />

      <SpAButton class="oauth-error-secondary" size="large" block @click="copyDiagnostics">
        {{ copied ? '排查信息已复制' : '复制排查信息' }}
      </SpAButton>

      <p class="oauth-error-diagnostics">
        错误码 {{ errorCode }}<template v-if="tenant"> · 租户 {{ tenant }}</template>
      </p>
    </div>
  </OauthStage>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { useRoute } from 'vue-router';
  import { useClipboard } from '@vueuse/core';
  import OauthStage from '@/components/oauth-stage/index.vue';
  import { hasManagementAuthorizationAttempt, requestManagementReloginOnce } from '@/utils/authorization-recovery-request';
  import { hasRecentInteractionRecoveryAttempt } from '@/utils/oauth-interaction';
  import { normalizeOauthErrorCode, normalizeOauthErrorTenant, resolveOauthErrorCopy } from './error-copy';

  const route = useRoute();
  const copied = ref(false);
  const { copy: copyToClipboard } = useClipboard({ legacy: true });

  const errorCode = computed(() => normalizeOauthErrorCode(route.query.error));
  const tenant = computed(() => normalizeOauthErrorTenant(route.query.tenant));
  const errorCopy = computed(() => resolveOauthErrorCopy(errorCode.value));
  const recentInteractionRecovery = hasRecentInteractionRecoveryAttempt();
  const canReturnToApplication = computed(
    () =>
      (errorCode.value === 'invalid_interaction' && hasManagementAuthorizationAttempt()) ||
      (!recentInteractionRecovery && window.history.length > 1),
  );

  /**
   * 只有管理端 user-web-bff 授权事务可恢复；租户业务应用必须回到自己的入口重新发起。
   * 刚经过 interaction recovery 时禁止盲目 history.back，避免回到旧认证页形成循环。
   */
  const returnToApplication = () => {
    if (errorCode.value === 'invalid_interaction' && hasManagementAuthorizationAttempt()) {
      requestManagementReloginOnce();
      window.location.replace('/401?auth_error=authorization_failed');
      return;
    }
    if (!recentInteractionRecovery && window.history.length > 1) {
      window.history.back();
    }
  };

  const copyDiagnostics = async () => {
    await copyToClipboard(
      [`error_code=${errorCode.value}`, tenant.value ? `tenant=${tenant.value}` : '', `time=${new Date().toISOString()}`]
        .filter(Boolean)
        .join('\n'),
    );
    copied.value = true;
  };
</script>

<style lang="less" scoped>
  .login-card {
    width: min(100%, 452px);
    padding: 0;
    box-sizing: border-box;
    animation: oauth-error-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes oauth-error-card-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .login-card {
      animation: none;
    }
  }

  .oauth-error-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 22px;
    text-align: center;

    h2 {
      margin: 0 0 8px;
      color: var(--oauth-text-heading);
      font-size: 24px;
      font-weight: 600;
      letter-spacing: -0.015em;
    }

    p {
      margin: 0;
      color: var(--oauth-text-secondary);
      font-size: 14px;
      line-height: 1.6;
    }
  }

  .oauth-error-icon {
    display: grid;
    width: 56px;
    height: 56px;
    margin-bottom: 16px;
    place-items: center;
    border-radius: 16px;
    background: linear-gradient(145deg, #fdf0d8, #f8dcae);
    color: #b9791a;
    font-size: 28px;
  }

  .oauth-error-hints {
    margin: 0 0 22px;
    padding: 16px 18px;
    border-radius: 12px;
    background: var(--oauth-stage-bg, #f4f6fb);
    list-style: none;

    li {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      color: var(--oauth-text-secondary);
      font-size: 13px;
      line-height: 1.7;

      & + li {
        margin-top: 6px;
      }

      .sp-icon {
        margin-top: 3px;
        color: #d4a13a;
        font-size: 12px;
      }
    }
  }

  .oauth-error-primary {
    margin-bottom: 12px;
  }

  .oauth-error-secondary {
    margin-bottom: 14px;
  }

  .oauth-error-diagnostics {
    margin: 0;
    color: var(--oauth-footer-text, #7b8499);
    font-size: 12px;
    text-align: center;
    word-break: break-all;
  }
</style>
