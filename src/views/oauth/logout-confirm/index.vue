<template>
  <OauthStage>
    <div class="login-card">
      <header class="logout-confirm-header">
        <span class="logout-confirm-icon"><SpIcon name="icon-safe" /></span>
        <h2>退出认证中心？</h2>
        <p>退出后，当前浏览器的统一认证登录将结束。</p>
      </header>

      <ul class="logout-confirm-points">
        <li>
          <SpIcon name="icon-check-circle" />
          <span>清理当前浏览器的认证中心会话</span>
        </li>
        <li>
          <SpIcon name="icon-check-circle" />
          <span>管理后台本地会话已提前清理</span>
        </li>
        <li>
          <SpIcon class="warning-icon" name="icon-exclamation-circle" />
          <span>其他应用和设备的会话可能仍然有效</span>
        </li>
      </ul>

      <SpAlert
        v-if="!confirmationToken"
        class="logout-confirm-error"
        type="error"
        :closable="false"
        title="退出确认凭据缺失或已失效，请返回应用重新退出。"
      />
      <SpAButton
        v-if="!confirmationToken"
        class="logout-confirm-submit logout-confirm-diagnostics"
        size="large"
        block
        @click="copyDiagnostics"
      >
        {{ copied ? '排查信息已复制' : '复制排查信息' }}
      </SpAButton>

      <form v-else class="logout-confirm-form" :action="logoutEndpoint" method="post">
        <input :name="CONFIRMATION_PARAMETER" type="hidden" :value="confirmationToken" />
        <input v-if="clientId" name="client_id" type="hidden" :value="clientId" />
        <SpAButton class="logout-confirm-submit" type="primary" size="large" block html-type="submit"> 确认退出 </SpAButton>
      </form>

      <p class="logout-confirm-footer">确认凭据仅在当前浏览器保留 5 分钟，且只能使用一次。</p>
    </div>
  </OauthStage>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { useRoute } from 'vue-router';
  import { useClipboard } from '@vueuse/core';
  import OauthStage from '@/components/oauth-stage/index.vue';

  const CONFIRMATION_PARAMETER = 'logout_confirmation';
  const route = useRoute();
  const copied = ref(false);
  const { copy: copyToClipboard } = useClipboard({ legacy: true });

  const confirmationToken = computed(() => {
    const value = route.query[CONFIRMATION_PARAMETER];
    return typeof value === 'string' && value.length > 0 && value.length <= 512 ? value : '';
  });

  const clientId = computed(() => {
    const value = route.query.client_id;
    return typeof value === 'string' && value.length > 0 && value.length <= 128 ? value : '';
  });

  const apiPrefix = String(import.meta.env.VITE_APP_BASE_API || '/api');
  const logoutEndpoint = `${apiPrefix}/oauth/logout`;

  const copyDiagnostics = async () => {
    const diagnostics = [
      `path=${window.location.pathname}`,
      'error=logout_confirmation_unavailable',
      `has_confirmation=${Boolean(confirmationToken.value)}`,
      `has_client_id=${Boolean(clientId.value)}`,
      `time=${new Date().toISOString()}`,
    ].join('\n');
    try {
      await copyToClipboard(diagnostics);
      copied.value = true;
    } catch {
      copied.value = false;
    }
  };
</script>

<style lang="less" scoped>
  .login-card {
    width: min(100%, 452px);
    padding: 0;
    box-sizing: border-box;
    animation: logout-confirm-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes logout-confirm-card-in {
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

  .logout-confirm-header {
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
      color: var(--oauth-text-body);
      font-size: 15px;
      line-height: 1.6;
    }
  }

  .logout-confirm-icon {
    display: grid;
    width: 56px;
    height: 56px;
    margin-bottom: 16px;
    place-items: center;
    border-radius: 16px;
    background: var(--oauth-identity-mark-bg);
    color: var(--oauth-primary);
    font-size: 26px;
  }

  .logout-confirm-points {
    display: grid;
    gap: 10px;
    width: 100%;
    margin: 0 0 24px;
    padding: 16px 20px;
    border: 1px solid var(--oauth-divider);
    border-radius: 10px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 14px;
    list-style: none;

    li {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    li :deep(.anticon) {
      color: var(--sp-color-strong-success);
      font-size: 16px;
    }

    li :deep(.anticon.warning-icon) {
      color: var(--sp-color-strong-warning);
    }
  }

  .logout-confirm-error {
    width: 100%;
    margin: 16px 0 0;
    border-radius: var(--oauth-input-radius);
  }

  .logout-confirm-submit {
    width: 100%;
    height: 46px;
    border: 0;
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.1em;
  }

  .logout-confirm-diagnostics {
    margin-top: 12px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    box-shadow: none;
  }

  .logout-confirm-retry {
    margin-top: 16px;
  }

  .logout-confirm-footer {
    margin: 20px 0 0;
    color: var(--oauth-text-secondary);
    font-size: 12px;
    text-align: center;
  }
</style>
