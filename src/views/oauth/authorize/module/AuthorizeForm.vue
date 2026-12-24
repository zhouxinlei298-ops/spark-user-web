<template>
  <section class="authorize-card" aria-label="OAuth 授权确认">
    <SpASpin :spinning="Boolean(loading)" class="authorize-spin">
      <div v-if="errorMessage" class="authorize-state authorize-state--error">
        <SpIcon name="icon-close-circle-fill" />
        <h1>授权请求无法继续</h1>
        <p>{{ errorMessage }}</p>
      </div>

      <template v-else>
        <div class="application-summary">
          <img v-if="clientDetail?.logo" :src="clientDetail.logo" alt="应用 Logo" class="application-logo" />
          <span v-else class="application-logo application-logo--placeholder"><SpIcon name="icon-apps" /></span>
          <div>
            <span class="application-label">应用正在请求访问</span>
            <h1>{{ clientDetail?.appName || '第三方应用' }}</h1>
            <span v-if="interactionView?.appType" class="application-type">{{ interactionView.appType }}</span>
          </div>
        </div>

        <div class="authorize-heading">
          <h2>允许此应用访问你的账户？</h2>
          <p>授权后，该应用将按照以下范围访问你的 {{ appName }} 账户。</p>
        </div>

        <div class="session-note">
          <span class="session-icon"><SpIcon name="icon-user" /></span>
          <span>当前已登录会话</span>
          <SpIcon name="icon-check-circle-fill" class="session-check" />
        </div>

        <div class="scope-heading">
          <span>该应用将获得以下权限</span>
          <small>{{ expiresText }}</small>
        </div>
        <div v-if="scopeInfos.length" class="scope-list">
          <div v-for="scope in scopeInfos" :key="scope.code" class="scope-item">
            <span class="scope-icon"><SpIcon name="icon-check-circle-fill" /></span>
            <div>
              <strong>{{ scope.name }}</strong>
              <span>{{ scope.description }}</span>
            </div>
          </div>
        </div>
        <div v-else class="scope-empty"><SpIcon name="icon-info-circle" /> 此应用不请求额外权限</div>

        <p class="privacy-tip"><SpIcon name="icon-info-circle" /> 你可以随时在安全设置中撤销此应用的授权。</p>
        <div class="authorize-actions">
          <SpAButton class="cancel-button" size="large" :disabled="authorizing" @click="handleCancel">取消</SpAButton>
          <SpAButton class="confirm-button" type="primary" size="large" :loading="authorizing" @click="handleConfirm">同意并授权</SpAButton>
        </div>
      </template>
    </SpASpin>
  </section>
</template>

<script lang="ts" setup>
  import { appName } from '@/config/app-name';
  import {
    assertAuthorizationInteractionTenant,
    getAuthorizationInteraction,
    navigateToAuthorizationResult,
    postAuthorizationInteraction,
    readSparkIamInteractionParameters,
    attemptInteractionRecovery,
    clearRecentInteractionRecoveryAttempt,
    describeAuthorizationInteractionError,
    type AuthorizationInteractionResult,
    type AuthorizationInteractionView,
  } from '@/utils/oauth-interaction';
  import type { ClientDetail, OAuthScope } from '../types';

  const route = useRoute();
  const interactionParameters = computed(() => readSparkIamInteractionParameters(route.query));
  const loading = ref(true);
  const authorizing = ref(false);
  const errorMessage = ref('');
  const clientDetail = ref<ClientDetail | null>(null);
  const interactionView = ref<AuthorizationInteractionView | null>(null);
  const scopeInfos = ref<OAuthScope[]>([]);

  const expiresText = computed(() => {
    const expiresIn = interactionView.value?.expiresIn;
    if (!expiresIn) return '授权请求有效期有限';
    const minutes = Math.max(1, Math.ceil(expiresIn / 60));
    return `${minutes} 分钟内有效`;
  });

  const fetchClientInfo = async () => {
    loading.value = true;
    try {
      const interaction = interactionParameters.value;
      const data = await getAuthorizationInteraction(interaction.interactionId);
      assertAuthorizationInteractionTenant(data, String(route.params.tenant));
      clearRecentInteractionRecoveryAttempt();
      interactionView.value = data;
      clientDetail.value = {
        appName: data.appName,
        logo: data.icon,
        description: data.appType,
      };
      scopeInfos.value = (data.scopes || []).map((scope) => {
        return { code: scope.code, name: scope.name || scope.code, description: scope.description || '' };
      });
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '获取应用授权信息失败，请重新发起登录');
    } finally {
      loading.value = false;
    }
  };

  const handleConfirm = async () => {
    authorizing.value = true;
    errorMessage.value = '';
    try {
      const interaction = interactionParameters.value;
      const result = await postAuthorizationInteraction<AuthorizationInteractionResult>('/oauth/interactions/resume', {
        interactionId: interaction.interactionId,
        csrfToken: interaction.csrfToken,
        consent: true,
      });
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '授权失败，请重新发起登录');
    } finally {
      authorizing.value = false;
    }
  };

  const handleCancel = async () => {
    authorizing.value = true;
    errorMessage.value = '';
    try {
      const interaction = interactionParameters.value;
      const result = await postAuthorizationInteraction<AuthorizationInteractionResult>('/oauth/interactions/deny', {
        interactionId: interaction.interactionId,
        csrfToken: interaction.csrfToken,
      });
      navigateToAuthorizationResult(result, interaction);
    } catch (error) {
      if (attemptInteractionRecovery(error, route.query)) {
        return;
      }
      errorMessage.value = describeAuthorizationInteractionError(error, '拒绝授权失败，请稍后重试');
    } finally {
      authorizing.value = false;
    }
  };

  onMounted(fetchClientInfo);
</script>

<style lang="less" scoped>
  .authorize-card {
    width: min(100%, 452px);
    padding: 34px 34px 26px;
    box-sizing: border-box;
    border: 1px solid var(--oauth-surface-border);
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
    box-shadow: var(--oauth-card-shadow);
    color: var(--oauth-text-heading);
    animation: authorize-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes authorize-card-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  .authorize-spin {
    width: 100%;
  }

  .application-summary {
    display: flex;
    align-items: center;
    gap: 15px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--oauth-divider);
  }

  .application-logo {
    width: 58px;
    height: 58px;
    flex: 0 0 58px;
    border-radius: 15px;
    object-fit: cover;
  }

  .application-logo--placeholder {
    display: grid;
    place-items: center;
    background: var(--oauth-identity-mark-bg);
    color: var(--oauth-primary);
    font-size: 25px;
  }

  .application-label {
    display: block;
    margin-bottom: 4px;
    color: var(--oauth-text-body);
    font-size: 12px;
  }

  .application-summary h1 {
    margin: 0;
    color: var(--oauth-text-heading);
    font-size: 20px;
  }

  .application-type {
    display: block;
    margin-top: 4px;
    color: var(--oauth-text-secondary);
    font-size: 12px;
  }

  .authorize-heading {
    margin: 19px 0 15px;
  }

  .authorize-heading h2 {
    margin: 0 0 8px;
    color: var(--oauth-text-heading);
    font-size: 25px;
    letter-spacing: -0.6px;
  }

  .authorize-heading p {
    margin: 0;
    color: var(--oauth-text-body);
    font-size: 14px;
    line-height: 1.65;
  }

  .session-note {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
    padding: 9px 13px;
    border: 1px solid var(--oauth-input-border);
    border-radius: 9px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 13px;
  }

  .session-icon {
    display: grid;
    width: 30px;
    height: 30px;
    place-items: center;
    border-radius: 50%;
    background: var(--oauth-identity-mark-bg);
    color: var(--oauth-primary);
  }

  .session-check {
    margin-left: auto;
    color: var(--oauth-primary);
    font-size: 17px;
  }

  .scope-heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 11px;
    color: var(--oauth-text-label);
    font-size: 13px;
    font-weight: 700;
  }

  .scope-heading small {
    color: var(--oauth-text-secondary);
    font-size: 11px;
    font-weight: 400;
  }

  .scope-list {
    max-height: none;
    overflow: open;
  }

  .scope-item {
    display: flex;
    gap: 11px;
    padding: 8px 0;
    border-bottom: 1px solid var(--oauth-divider);
  }

  .scope-item:last-child {
    border-bottom: 0;
  }

  .scope-icon {
    color: var(--oauth-primary);
    font-size: 17px;
  }

  .scope-item strong,
  .scope-item span {
    display: block;
  }

  .scope-item strong {
    color: var(--oauth-text-heading);
    font-size: 14px;
  }

  .scope-item div span {
    margin-top: 3px;
    color: var(--oauth-text-body);
    font-size: 12px;
    line-height: 1.45;
  }

  .scope-empty,
  .privacy-tip {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--oauth-footer-text);
    font-size: 12px;
    line-height: 1.55;
  }

  .scope-empty {
    padding: 16px 0;
  }

  .privacy-tip {
    margin: 14px 0 18px;
  }

  .privacy-tip :deep(.anticon),
  .scope-empty :deep(.anticon) {
    flex: 0 0 auto;
    color: var(--oauth-accent-link);
  }

  .authorize-actions {
    display: grid;
    grid-template-columns: 1fr 1.55fr;
    gap: 11px;
  }

  .cancel-button {
    border-color: var(--oauth-input-border);
    color: var(--oauth-text-label);
  }

  .confirm-button {
    border: 0;
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
  }

  .authorize-state {
    padding: 45px 16px;
    text-align: center;
  }

  .authorize-state > :first-child {
    color: #e34d59;
    font-size: 40px;
  }

  .authorize-state h1 {
    margin: 20px 0 8px;
    font-size: 22px;
  }

  .authorize-state p {
    margin: 0;
    color: var(--oauth-text-body);
    font-size: 14px;
    line-height: 1.6;
  }

  @media (prefers-reduced-motion: reduce) {
    .authorize-card {
      animation: none;
    }
  }

  @media (max-width: 600px) {
    .authorize-card {
      padding: 25px 20px 22px;
    }

    .authorize-heading h2 {
      font-size: 22px;
    }

    .authorize-actions {
      grid-template-columns: 1fr;
    }

    .confirm-button {
      order: -1;
    }
  }
</style>
