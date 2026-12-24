<template>
  <OauthStage>
    <div class="public-card">
      <!-- 非表单态统一为「图标 + 标题 + 说明 + 动作」状态视图，填满门户统一卡高（520px）。 -->
      <div v-if="!policyReady" class="fp-state">
        <span class="fp-state-icon"><SpIcon name="icon-lock" /></span>
        <h2 class="fp-state-title">暂时无法自助找回密码</h2>
        <p class="fp-state-desc">当前租户未启用密码找回功能，请联系管理员重置，或返回登录使用其他方式验证。</p>
        <SpAButton type="primary" size="large" block class="fp-state-action" @click="goLogin">返回登录</SpAButton>
      </div>
      <div v-else-if="completed" class="fp-state">
        <span class="fp-state-icon is-success"><SpIcon name="icon-check-circle-fill" /></span>
        <h2 class="fp-state-title">密码已重置完成</h2>
        <p class="fp-state-desc">请使用新密码重新登录。</p>
        <SpAButton type="primary" size="large" block class="fp-state-action" @click="goLogin">返回登录</SpAButton>
      </div>
      <div v-else-if="pending" class="fp-state">
        <span class="fp-state-icon"><SpIcon name="icon-safe" /></span>
        <h2 class="fp-state-title">重置申请已提交</h2>
        <p class="fp-state-desc">密码修改正在等待安全处理完成，完成后即可使用新密码登录。</p>
        <SpAButton type="primary" size="large" block class="fp-state-action" :loading="Boolean(loading)" @click="refreshStatus">
          查询处理状态
        </SpAButton>
        <div class="public-links">
          <router-link
            :to="{ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: interactionQuery }"
            @click.prevent="goLogin"
            >返回登录</router-link
          >
        </div>
      </div>
      <template v-else>
        <h2>找回密码</h2>
        <SpAForm :model="form" layout="vertical" @finish="submit">
          <SpAFormItem name="identifier" label="邮箱" :rules="[{ required: true, message: '请输入邮箱' }]">
            <SpAInput v-model:value="form.identifier" autocomplete="email" />
          </SpAFormItem>
          <SpAFormItem name="code" label="验证码" :rules="[{ required: true, message: '请输入验证码' }]">
            <SpAInput v-model:value="form.code" autocomplete="one-time-code">
              <template #suffix>
                <SpAButton type="text" size="small" :loading="sending" :disabled="countdown > 0" @click="sendCode">
                  {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
                </SpAButton>
              </template>
            </SpAInput>
          </SpAFormItem>
          <SpAFormItem name="password" label="新密码" :rules="[{ required: true, message: '请输入新密码' }]">
            <SpAInputPassword v-model:value="form.password" autocomplete="new-password" />
          </SpAFormItem>
          <SpAButton type="primary" html-type="submit" block :loading="Boolean(loading)">重置密码</SpAButton>
        </SpAForm>
        <div class="public-links">
          <router-link
            :to="{ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: interactionQuery }"
            @click.prevent="goLogin"
            >返回登录</router-link
          >
        </div>
      </template>
      <SpAlert v-if="message" class="public-message" type="info" :title="message" />
    </div>
  </OauthStage>
</template>

<script setup lang="ts">
  import { getPublicRegistrationPolicy, getPublicTenantLoginPolicy, type PublicTenantLoginPolicy } from '@/api/public-auth';
  import { interactionNavigationQuery, resolveInteractionContinuation, verifyOptionalInteractionTenant } from '@/utils/oauth-interaction';
  import { PublicAccountFlow } from '@/api/public-account-flow';

  const route = useRoute();
  const router = useRouter();
  /** 登录 / 注册 / 找回密码之间透传授权交互参数。 */
  const interactionQuery = computed(() => interactionNavigationQuery(route.query));
  const tenant = computed(() => String(route.params.tenant || ''));
  const loading = ref(false);
  const sending = ref(false);
  const policyReady = ref(false);
  const policy = ref<PublicTenantLoginPolicy>();
  const pending = ref(false);
  const completed = ref(false);
  const message = ref('');
  const publicFlow = new PublicAccountFlow(() => tenant.value, 'password-reset');
  const deliveryAvailable = ref(false);
  const countdown = ref(0);
  const form = ref({ identifier: '', code: '', password: '' });
  let countdownTimer: number | undefined;

  const stopCountdown = () => {
    if (countdownTimer !== undefined) {
      window.clearInterval(countdownTimer);
      countdownTimer = undefined;
    }
    countdown.value = 0;
  };

  const startCountdown = () => {
    stopCountdown();
    countdown.value = 60;
    countdownTimer = window.setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) stopCountdown();
    }, 1000);
  };

  const loadPolicy = async () => {
    try {
      const [loginPolicy, registrationPolicy] = await Promise.all([
        getPublicTenantLoginPolicy(tenant.value),
        getPublicRegistrationPolicy(tenant.value),
      ]);
      policy.value = loginPolicy;
      deliveryAvailable.value = registrationPolicy.deliveryAvailable === true;
      policyReady.value = policy.value.passwordResetEnabled === true;
    } catch {
      policyReady.value = false;
    }
  };

  const sendCode = async () => {
    if (sending.value || !policyReady.value || countdown.value > 0) return;
    sending.value = true;
    message.value = '';
    try {
      if (!deliveryAvailable.value) {
        message.value = '验证码服务暂不可用，请稍后再试';
        return;
      }
      await publicFlow.sendCode(form.value.identifier);
      startCountdown();
      message.value = '如果该账号符合条件，验证码将发送到目标地址';
    } catch {
      message.value = '如果该账号符合条件，验证码将发送到目标地址';
    } finally {
      sending.value = false;
    }
  };

  const submit = async () => {
    if (loading.value) return;
    const passwordPolicy = policy.value?.passwordPolicy;
    if (
      !passwordPolicy ||
      form.value.password.length < passwordPolicy.minLength ||
      (passwordPolicy.requireMixedCase && !(/[a-z]/.test(form.value.password) && /[A-Z]/.test(form.value.password)))
    ) {
      message.value = `密码至少 ${passwordPolicy?.minLength || 12} 位，且需包含大写和小写字母`;
      return;
    }
    loading.value = true;
    message.value = '';
    try {
      const result = await publicFlow.complete({
        identifier: form.value.identifier,
        verificationCode: form.value.code,
        password: form.value.password,
      });
      if (result.status === 'PASSWORD_RESET_COMPLETED' && result.nextAction === 'LOGIN') {
        completed.value = true;
      } else if (result.status !== 'PASSWORD_RESET_PENDING' || result.nextAction !== 'WAIT_FOR_REVOCATION') {
        throw new Error('unexpected reset result');
      } else {
        pending.value = true;
      }
      form.value.password = '';
      form.value.code = '';
      stopCountdown();
    } catch {
      message.value = '重置信息无效或已过期';
    } finally {
      loading.value = false;
    }
  };

  const refreshStatus = async () => {
    if (loading.value) return;
    loading.value = true;
    message.value = '';
    try {
      const result = await publicFlow.recover();
      if (result.status === 'PASSWORD_RESET_COMPLETED' && result.nextAction === 'LOGIN') {
        pending.value = false;
        completed.value = true;
        message.value = '';
      } else if (result.status === 'PASSWORD_RESET_PENDING' && result.nextAction === 'WAIT_FOR_REVOCATION') {
        message.value = '安全处理尚未完成，请稍后查询';
      } else {
        message.value = '暂时无法确认处理结果，请稍后查询';
      }
    } catch {
      message.value = '暂时无法查询处理状态，请稍后再试';
    } finally {
      loading.value = false;
    }
  };

  const goLogin = async () => {
    const continuation = await resolveInteractionContinuation(route.query, tenant.value);
    if (continuation.kind === 'continue') {
      await router.push({ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: continuation.query });
      return;
    }
    if (continuation.kind === 'recovery-navigated') return;
    message.value =
      continuation.kind === 'return-app'
        ? '本次页面没有可继续的登录请求，请回到发起登录的应用重新发起。'
        : '登录请求状态暂时无法确认，请稍后重试或回到发起登录的应用。';
  };

  onMounted(() => {
    // 携带交互参数进入时做条件化租户断言（错配即服务端恢复导航）；独立自助找回不受影响。
    // 两者并发触发、互不等待；失败已在各自内部处理，这里只防未处理的 Promise 拒绝。
    verifyOptionalInteractionTenant(route.query, tenant.value).catch(() => undefined);
    loadPolicy().catch(() => undefined);
  });
  onBeforeUnmount(() => {
    stopCountdown();
    form.value = { identifier: '', code: '', password: '' };
    pending.value = false;
    completed.value = false;
    publicFlow.clear();
    message.value = '';
  });
</script>

<style scoped lang="less">
  .public-card {
    width: min(100%, 452px);
    padding: 34px 34px 30px;
    margin: 0 auto;
    box-sizing: border-box;
    border: 1px solid var(--oauth-surface-border);
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
    box-shadow: var(--oauth-card-shadow);

    > h2 {
      margin: 0 0 24px;
      color: var(--oauth-text-heading);
      font-size: 27px;
      font-weight: 700;
      line-height: 34px;
    }
  }

  .public-links {
    margin-top: 16px;
    text-align: center;
  }

  // 非表单态状态视图：居中图标块 + 标题 + 说明 + 主动作，撑起门户统一卡高。
  .fp-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 30px 8px 12px;
    text-align: center;
  }

  .fp-state-icon {
    display: grid;
    width: 52px;
    height: 52px;
    flex: none;
    border-radius: 12px;
    background: var(--oauth-identity-mark-bg);
    color: var(--oauth-primary);
    place-items: center;
    font-size: 24px;

    &.is-success {
      color: #12b76a;
    }
  }

  .fp-state-title {
    margin: 18px 0 0;
    color: var(--oauth-text-heading);
    font-size: 27px;
    font-weight: 700;
    line-height: 34px;
  }

  .fp-state-desc {
    margin: 10px 0 0;
    max-width: 300px;
    color: var(--oauth-text-body);
    font-size: 13px;
    line-height: 1.7;
  }

  .fp-state-action {
    margin-top: 26px;
    height: 48px;
    border-radius: 12px;
  }

  .public-message {
    margin-top: 16px;
  }

  .public-card :deep(.ant-form-item-label > label) {
    margin-bottom: 8px;
    color: var(--oauth-text-label);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .public-card :deep(.ant-input),
  .public-card :deep(.ant-input-affix-wrapper),
  .public-card :deep(.ant-btn-primary) {
    height: 48px;
    border-radius: 12px;
  }

  .public-card :deep(.ant-btn-primary) {
    color: var(--oauth-btn-ink);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.08em;
  }
</style>
