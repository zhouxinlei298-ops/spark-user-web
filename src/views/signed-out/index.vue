<template>
  <OauthStage :appearance-tenant="appearanceTenant">
    <section class="login-card signed-out-card" aria-live="polite">
      <span class="signed-out-state">
        <SpIcon name="icon-lock" />
        已离开管理后台
      </span>

      <header class="signed-out-header">
        <span class="signed-out-icon"><SpIcon name="icon-safe" /></span>
        <h2>管理后台会话已结束</h2>
        <p>当前浏览器不会再自动进入管理后台，认证中心退出结果以确认页完成为准。</p>
      </header>

      <dl class="signed-out-status">
        <div>
          <dt><SpIcon name="icon-check-circle" />管理后台</dt>
          <dd>本地会话与浏览器 Cookie 已清理</dd>
        </div>
        <div>
          <dt><SpIcon name="icon-exclamation-circle" />认证中心</dt>
          <dd>如确认页被关闭或网络中断，SSO 会话可能仍然有效</dd>
        </div>
        <div>
          <dt><SpIcon name="icon-user-group" />其他入口</dt>
          <dd>其他应用和设备的会话不受本页面自动管理</dd>
        </div>
      </dl>

      <SpAButton class="signed-out-submit" type="primary" size="large" block @click="reenterManagementConsole">
        重新进入管理后台
      </SpAButton>

      <p class="signed-out-note"> 点击后将发起一次新的管理后台授权；若认证中心会话仍有效，可能直接返回控制台。</p>
    </section>
  </OauthStage>
</template>

<script lang="ts" setup>
  import OauthStage from '@/components/oauth-stage/index.vue';
  import { computed } from 'vue';
  import { useRoute } from 'vue-router';
  import { MASTER_TENANT_ID } from '@/config/tenant-auth.config';
  import { startManagementAuthorization } from '@/utils/oauth-authorization';

  const route = useRoute();
  // 展示租户只影响公共退出页品牌，不授予认证上下文；无租户时管理端回落 master。
  const appearanceTenant = computed(() => {
    const value = route.params.tenant;
    return typeof value === 'string' && value ? value : MASTER_TENANT_ID;
  });

  const reenterManagementConsole = () => startManagementAuthorization({ returnTo: '/' });
</script>

<style lang="less" scoped>
  .signed-out-card {
    width: min(100%, 452px);
    padding: 0;
    box-sizing: border-box;
    animation: signed-out-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes signed-out-card-in {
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
    .signed-out-card {
      animation: none;
    }
  }

  .signed-out-state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 18px;
    padding: 5px 10px;
    border: 1px solid var(--oauth-divider);
    border-radius: 999px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .signed-out-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 22px;
    text-align: center;

    h2 {
      margin: 0 0 8px;
      color: var(--oauth-text-heading);
      font-size: 24px;
      font-weight: 650;
      letter-spacing: -0.015em;
    }

    p {
      max-width: 330px;
      margin: 0;
      color: var(--oauth-text-body);
      font-size: 14px;
      line-height: 1.7;
    }
  }

  .signed-out-icon {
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

  .signed-out-status {
    display: grid;
    gap: 0;
    width: 100%;
    margin: 0 0 22px;
    padding: 4px 0;
    border: 1px solid var(--oauth-divider);
    border-radius: var(--oauth-card-radius, 12px);
    background: var(--oauth-input-bg);

    div {
      display: grid;
      grid-template-columns: 92px 1fr;
      gap: 12px;
      align-items: start;
      padding: 13px 16px;

      & + div {
        border-top: 1px solid var(--oauth-divider);
      }
    }

    dt {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--oauth-text-heading);
      font-size: 13px;
      font-weight: 650;
    }

    dd {
      margin: 0;
      color: var(--oauth-text-secondary);
      font-size: 13px;
      line-height: 1.6;
    }
  }

  .signed-out-submit {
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

  .signed-out-note {
    margin: 14px 0 0;
    color: var(--oauth-footer-text, #7b8499);
    font-size: 12px;
    line-height: 1.7;
    text-align: center;
  }

  @media (max-width: 480px) {
    .signed-out-status div {
      grid-template-columns: 1fr;
      gap: 5px;
    }
  }
</style>
