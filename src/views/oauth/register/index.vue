<template>
  <OauthStage>
    <div class="public-card">
      <header class="register-header">
        <h2>注册账号</h2>
        <p>填写以下信息创建账号</p>
      </header>
      <SpAlert v-if="!policyReady" type="warning" title="注册功能不可用" />
      <template v-else-if="!hasSupportedRegistrationMethod">
        <SpAlert type="warning" title="当前租户未启用支持的注册方式" />
        <div class="public-links">
          <router-link
            :to="{ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: interactionQuery }"
            @click.prevent="goLogin"
            >返回登录</router-link
          >
        </div>
      </template>
      <template v-else-if="completed">
        <section class="success-panel" aria-live="polite">
          <div class="success-head">
            <span class="success-badge">
              <SpIcon name="CheckCircleFilled" />
            </span>
            <div>
              <p class="success-eyebrow">{{ isPendingApproval ? 'PENDING APPROVAL' : 'REGISTRATION COMPLETE' }}</p>
              <h2>{{ successTitle }}</h2>
            </div>
          </div>
          <p class="success-description">{{ successDescription }}</p>

          <dl class="success-summary">
            <div>
              <dt>登录账号</dt>
              <dd>{{ registeredIdentifier || '-' }}</dd>
            </div>
            <div>
              <dt>注册方式</dt>
              <dd>{{ registeredMethodLabel }}</dd>
            </div>
            <div>
              <dt>当前状态</dt>
              <dd>
                <span class="status-pill" :class="isPendingApproval ? 'pending' : 'active'">{{ registeredStatusLabel }}</span>
              </dd>
            </div>
          </dl>

          <div class="next-steps">
            <strong>接下来</strong>
            <p v-if="isPendingApproval">管理员审核通过后，即可使用上方账号和注册时设置的密码登录。</p>
            <p v-else>点击下方按钮进入登录页，使用上方账号和刚才设置的密码完成首次登录。</p>
          </div>

          <SpAButton class="register-submit-btn success-action" type="primary" @click="goLogin"> 返回登录 </SpAButton>
          <p class="success-footnote">注册结果已提交到 {{ tenant || '当前租户' }}；关闭页面不会影响账号状态。</p>
        </section>
      </template>
      <SpAForm v-else class="register-form" :model="form" layout="vertical" size="large" @finish="submit">
        <SpAFormItem v-if="registrationMethodOptions.length > 1" class="compact-item">
          <SpARadioGroup v-model:value="registrationMethod" :options="registrationMethodOptions" />
        </SpAFormItem>
        <SpAFormItem name="identifier" class="compact-item" :rules="identifierRules">
          <SpAInput
            v-model:value="form.identifier"
            class="form-input"
            :aria-label="identifierLabel"
            :autocomplete="identifierAutocomplete"
            :placeholder="identifierPlaceholder"
          >
            <template #prefix><SpIcon name="icon-user" /></template>
          </SpAInput>
        </SpAFormItem>
        <SpAFormItem v-if="isEmailRegistration" name="code" class="compact-item" :rules="[{ required: true, message: '请输入验证码' }]">
          <SpAInput
            v-model:value="form.code"
            class="form-input"
            aria-label="验证码"
            placeholder="请输入验证码"
            autocomplete="one-time-code"
          >
            <template #suffix>
              <SpAButton class="send-code-button" type="text" size="small" :loading="sending" :disabled="countdown > 0" @click="sendCode">
                {{ countdown > 0 ? `${countdown}s 后可重发` : '发送验证码' }}
              </SpAButton>
            </template>
          </SpAInput>
        </SpAFormItem>
        <SpAFormItem name="password" class="compact-item" :rules="passwordRules">
          <SpAInputPassword
            v-model:value="form.password"
            class="form-input"
            aria-label="密码"
            placeholder="请输入密码"
            autocomplete="new-password"
          >
            <template #prefix><SpIcon name="icon-lock" /></template>
          </SpAInputPassword>
          <!-- 满足状态清单：规则来自后端 passwordPolicy；未输入时中性灰，输入后按通过/未通过着色 -->
          <ul class="password-checks" aria-live="polite">
            <li v-for="check in passwordChecks" :key="check.label" :class="check.state">
              <SpIcon :name="check.state === 'passed' ? 'CheckCircleFilled' : 'CloseCircleFilled'" />
              {{ check.label }}
            </li>
          </ul>
        </SpAFormItem>
        <SpAFormItem name="confirmPassword" class="compact-item" :rules="confirmPasswordRules">
          <SpAInputPassword
            v-model:value="form.confirmPassword"
            class="form-input"
            aria-label="确认密码"
            placeholder="请再次输入密码"
            autocomplete="new-password"
          >
            <template #prefix><SpIcon name="icon-safe" /></template>
          </SpAInputPassword>
        </SpAFormItem>
        <!-- terms 不走 antd Form rules：Checkbox 用 v-model:checked 直连本地 form（不经 Form store），
             rules 校验读到的是 undefined，勾选与否都会误拦 @finish；未勾选拦截统一收敛到 submit 守卫 -->
        <SpAFormItem name="terms" class="compact-item terms-item">
          <SpACheckbox v-model:checked="form.terms">
            我已阅读并同意
            <SpATypographyLink @click.stop.prevent="openAgreement('terms')">服务条款</SpATypographyLink>
            和
            <SpATypographyLink @click.stop.prevent="openAgreement('privacy')">隐私政策</SpATypographyLink>
          </SpACheckbox>
        </SpAFormItem>
        <SpAButton class="register-submit-btn" type="primary" html-type="submit" :loading="Boolean(loading)">注册</SpAButton>
      </SpAForm>
      <SpAlert v-if="message" class="public-message" :type="messageType" :title="message" />
      <div v-if="policyReady && !completed" class="public-links">
        <router-link
          :to="{ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: interactionQuery }"
          @click.prevent="goLogin"
          >已有账号？去登录</router-link
        >
      </div>
      <SpAModal v-model:open="agreementVisible" :title="agreementTitle" :footer="false">
        <SpAlert type="info" show-icon
          ><template #title>当前协议版本：{{ policy?.termsVersion || '-' }}</template></SpAlert
        >
        <p class="agreement-copy">注册并使用本服务即表示你已阅读并同意当前版本协议。协议记录会保存于账号安全信息中，便于后续查询。</p>
      </SpAModal>
    </div>
  </OauthStage>
</template>

<script setup lang="ts">
  import type { Rule as FieldRule } from 'antdv-next';
  import { getPublicRegistrationPolicy, type PublicRegistrationPolicy } from '@/api/public-auth';
  import { interactionNavigationQuery, resolveInteractionContinuation, verifyOptionalInteractionTenant } from '@/utils/oauth-interaction';
  import { PublicAccountFlow } from '@/api/public-account-flow';

  const route = useRoute();
  const router = useRouter();
  /** 登录 / 注册 / 找回密码之间透传授权交互参数，避免丢失 interaction_id 后落回错误态。 */
  const interactionQuery = computed(() => interactionNavigationQuery(route.query));
  const tenant = computed(() => String(route.params.tenant || ''));
  const loading = ref(false);
  const sending = ref(false);
  const policyReady = ref(false);
  const emailRegistrationEnabled = ref(false);
  const passwordRegistrationEnabled = ref(false);
  const registrationMethod = ref<'password' | 'email'>('password');
  const policy = ref<PublicRegistrationPolicy>();
  const completed = ref(false);
  const successMessage = ref('');
  const registeredStatus = ref<'ACTIVE' | 'PENDING_APPROVAL'>('ACTIVE');
  const message = ref('');
  /** 提示语义：错误（提交/校验失败）与信息（验证码已发送）分开，避免失败也显示成蓝色 info */
  const messageType = ref<'error' | 'info'>('info');
  const publicFlow = new PublicAccountFlow(() => tenant.value, 'registration');
  const countdown = ref(0);
  const agreementVisible = ref(false);
  const agreementType = ref<'terms' | 'privacy'>('terms');
  const form = ref({ identifier: '', code: '', password: '', confirmPassword: '', terms: false });
  let countdownTimer: number | undefined;

  const stopCountdown = () => {
    if (countdownTimer !== undefined) {
      window.clearInterval(countdownTimer);
      countdownTimer = undefined;
    }
    countdown.value = 0;
  };

  const agreementTitle = computed(() => (agreementType.value === 'terms' ? '服务条款' : '隐私政策'));
  const passwordPolicy = computed(() => policy.value?.passwordPolicy);
  const passwordChecks = computed(() => {
    const minLength = passwordPolicy.value?.minLength || 12;
    const requireMixedCase = passwordPolicy.value?.requireMixedCase !== false;
    const value = form.value.password;
    const touched = value.length > 0;
    const state = (passed: boolean): 'idle' | 'passed' | 'failed' => {
      if (!touched) return 'idle';
      return passed ? 'passed' : 'failed';
    };
    return [
      { label: `至少 ${minLength} 位`, state: state(value.length >= minLength) },
      ...(requireMixedCase ? [{ label: '同时包含大写和小写字母', state: state(/[a-z]/.test(value) && /[A-Z]/.test(value)) }] : []),
    ];
  });
  // 详细策略不再放进字段 rules：下方满足状态清单已实时表达「哪条没过」，
  // 再在字段下报「密码至少 N 位 / 需包含大小写」会同屏重复。这里只保留必填，
  // 提交前用 passwordChecks 兜底（见 submit）。
  const passwordRules = computed<FieldRule[]>(() => [{ required: true, message: '请输入密码' }]);
  const confirmPasswordRules = computed<FieldRule[]>(() => [
    { required: true, message: '请再次输入密码' },
    {
      validator: (_rule: unknown, value: string) =>
        value === form.value.password ? Promise.resolve() : Promise.reject(new Error('两次输入的密码不一致')),
    },
  ]);
  const goLogin = () => {
    return resolveInteractionContinuation(route.query, tenant.value).then((continuation) => {
      if (continuation.kind === 'continue') {
        router.push({ name: 'TenantAuthLogin', params: { tenant: route.params.tenant }, query: continuation.query });
        return;
      }
      if (continuation.kind === 'recovery-navigated') return;
      message.value =
        continuation.kind === 'return-app'
          ? '本次页面没有可继续的登录请求，请回到发起登录的应用重新发起。'
          : '登录请求状态暂时无法确认，请稍后重试或回到发起登录的应用。';
      messageType.value = 'info';
    });
  };
  const hasSupportedRegistrationMethod = computed(() => emailRegistrationEnabled.value || passwordRegistrationEnabled.value);
  const registrationMethodOptions = computed(() => [
    ...(passwordRegistrationEnabled.value ? [{ label: '账号密码', value: 'password' }] : []),
    ...(emailRegistrationEnabled.value ? [{ label: '邮箱验证码', value: 'email' }] : []),
  ]);
  const isEmailRegistration = computed(() => registrationMethod.value === 'email');
  const identifierLabel = computed(() => (isEmailRegistration.value ? '邮箱' : '账号'));
  const isPendingApproval = computed(() => registeredStatus.value === 'PENDING_APPROVAL');
  const registeredIdentifier = computed(() => form.value.identifier);
  const registeredMethodLabel = computed(() => (isEmailRegistration.value ? `${identifierLabel.value}验证码` : '账号密码'));
  const registeredStatusLabel = computed(() => (isPendingApproval.value ? '待审核' : '正常'));
  const successTitle = computed(() => (isPendingApproval.value ? '注册申请已提交' : '账号创建完成'));
  const successDescription = computed(() =>
    isPendingApproval.value ? '账号信息已安全提交，当前流程不需要重复注册。' : '账号已创建并激活，可以立即返回登录页使用。',
  );
  const identifierAutocomplete = computed(() => (isEmailRegistration.value ? 'email' : 'username'));
  const identifierPlaceholder = computed(() => (isEmailRegistration.value ? '请输入邮箱' : '3-64 位字母、数字、点、下划线或中划线'));
  const identifierRules = computed<FieldRule[]>(() =>
    isEmailRegistration.value
      ? [
          { required: true, message: '请输入邮箱' },
          { type: 'email', message: '请输入有效邮箱' },
        ]
      : [
          { required: true, message: '请输入账号' },
          { min: 3, message: '账号至少 3 个字符' },
          { max: 64, message: '账号最多 64 个字符' },
          { pattern: /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._-]{1,62}[A-Za-z0-9]$/, message: '账号格式无效' },
        ],
  );

  watch(registrationMethod, () => {
    stopCountdown();
    publicFlow.clear();
    form.value.identifier = '';
    form.value.code = '';
    message.value = '';
  });

  const openAgreement = (type: 'terms' | 'privacy') => {
    agreementType.value = type;
    agreementVisible.value = true;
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
      const loadedPolicy: PublicRegistrationPolicy = await getPublicRegistrationPolicy(tenant.value);
      policy.value = loadedPolicy;
      policyReady.value = loadedPolicy.enabled;
      const methods = loadedPolicy.methods || [];
      emailRegistrationEnabled.value = loadedPolicy.enabled && methods.includes('email');
      passwordRegistrationEnabled.value = loadedPolicy.enabled && methods.includes('password');
      if (
        (registrationMethod.value === 'email' && !emailRegistrationEnabled.value) ||
        (registrationMethod.value === 'password' && !passwordRegistrationEnabled.value)
      ) {
        registrationMethod.value = passwordRegistrationEnabled.value ? 'password' : 'email';
      }
    } catch {
      policyReady.value = false;
      emailRegistrationEnabled.value = false;
      passwordRegistrationEnabled.value = false;
    }
  };

  const sendCode = async () => {
    // in-flight 守卫必须放函数第一行：按钮的 loading/disabled 要等下一次渲染才生效，
    // 同一帧内的连点/回车会绕过 DOM 状态；这里同步短路，防止重复发码。
    if (sending.value) return;
    if (!isEmailRegistration.value || !emailRegistrationEnabled.value || countdown.value > 0) return;
    sending.value = true;
    message.value = '';
    try {
      if (!policy.value?.deliveryAvailable) {
        message.value = '验证码服务暂不可用，请稍后再试';
        messageType.value = 'info';
        return;
      }
      await publicFlow.sendCode(form.value.identifier);
      startCountdown();
      message.value = '如果该账号符合条件，验证码将发送到目标地址';
      messageType.value = 'info';
    } catch {
      message.value = '如果该账号符合条件，验证码将发送到目标地址';
      messageType.value = 'info';
    } finally {
      sending.value = false;
    }
  };

  const submit = async () => {
    // 防重复提交用同步 in-flight 守卫，不做输入防抖：提交是显式动作，应当立即响应；
    // `:loading` 只能阻止渲染之后的点击，同一帧内的连点会穿透 DOM 状态。
    if (loading.value) return;
    // 一致性在字段 rules 校验；密码策略由清单表达，这里只做「未全绿不提交」的静默兜底
    if (passwordChecks.value.some((check) => check.state !== 'passed')) {
      return;
    }
    // #7：未勾选协议的守卫。async-validator 的 required 对 boolean false 视为合法值，
    // 字段 rules 拦不住提交（曾以「注册信息无效或已过期」泛化文案暴露），这里显式阻断并给出可操作提示。
    if (!form.value.terms) {
      message.value = '请先阅读并同意服务条款和隐私政策';
      messageType.value = 'error';
      return;
    }
    loading.value = true;
    message.value = '';
    try {
      const result = await publicFlow.complete(
        {
          identifier: form.value.identifier,
          verificationCode: form.value.code,
          password: form.value.password,
          termsAccepted: form.value.terms,
          termsVersion: policy.value?.termsVersion || '',
        },
        isEmailRegistration.value ? {} : { startMethod: 'password' },
      );
      if (result.status === 'USERNAME_EXISTS') {
        message.value = result.message || '用户名已存在';
        messageType.value = 'error';
        return;
      }
      completed.value = true;
      registeredStatus.value = result.status === 'PENDING_APPROVAL' ? 'PENDING_APPROVAL' : 'ACTIVE';
      successMessage.value = result.status === 'PENDING_APPROVAL' ? '已提交审核，请等待处理' : '注册成功，请返回登录页登录';
      form.value.password = '';
      form.value.confirmPassword = '';
      form.value.code = '';
      stopCountdown();
    } catch {
      message.value = '注册信息无效或已过期';
      messageType.value = 'error';
    } finally {
      loading.value = false;
    }
  };

  onMounted(() => {
    // 携带交互参数进入时做条件化租户断言（错配即服务端恢复导航）；独立自助注册不受影响。
    // 两者并发触发、互不等待；失败已在各自内部处理，这里只防未处理的 Promise 拒绝。
    verifyOptionalInteractionTenant(route.query, tenant.value).catch(() => undefined);
    loadPolicy().catch(() => undefined);
  });
  onBeforeUnmount(() => {
    stopCountdown();
    form.value = { identifier: '', code: '', password: '', confirmPassword: '', terms: false };
    publicFlow.clear();
    message.value = '';
    messageType.value = 'info';
    successMessage.value = '';
    registeredStatus.value = 'ACTIVE';
  });
</script>

<style scoped lang="less">
  .public-card {
    width: min(100%, 452px);
    padding: 28px 32px 26px;
    margin: 0 auto;
    box-sizing: border-box;
    border: 1px solid var(--oauth-surface-border);
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
    box-shadow: var(--oauth-card-shadow);
  }

  .register-header {
    margin-bottom: 24px;
    text-align: left;

    h2 {
      margin: 0;
      color: var(--oauth-text-heading);
      font-size: 27px;
      font-weight: 600;
      letter-spacing: -0.015em;
      line-height: 34px;
    }

    p {
      margin: 5px 0 0;
      color: var(--oauth-text-body);
      font-size: 13px;
      line-height: 20px;
    }
  }

  // 与登录页同构：不放逐字段 label（信息由占位符 + aria-label 承担），
  // 并把默认 24px 的表单项下间距收紧到 16px，避免卡片被撑得过高。
  .register-form :deep(.ant-form-item.compact-item) {
    margin-bottom: 21px;
  }

  .register-form :deep(.terms-item) {
    margin-bottom: 19px;
  }

  .form-input {
    width: 100%;
    height: 48px;
    border-radius: 12px;
  }

  .send-code-button {
    min-width: 104px;
    text-align: right;
  }

  .password-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    margin: 9px 0 0;
    padding: 0;
    list-style: none;

    li {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      line-height: 16px;
      transition: color 0.2s ease;

      &.passed {
        color: var(--sp-success-6);
      }

      &.failed {
        color: var(--sp-danger-6);
      }
    }
  }

  .register-submit-btn {
    width: 100%;
    height: 48px;
    margin-top: 2px;
    border: 0;
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.08em;
  }

  .public-links {
    margin-top: 12px;
    text-align: center;
  }

  .public-message {
    margin-top: 16px;
  }

  .register-submit-btn {
    margin-top: 16px;
  }

  .agreement-copy {
    margin: 16px 0 0;
    color: var(--sp-color-text-secondary);
    line-height: 1.8;
  }

  .success-panel {
    padding-top: 4px;
  }

  .success-head {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    text-align: left;

    > div {
      min-width: 0;
    }
  }

  .success-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 44px;
    height: 44px;
    border: 1px solid rgba(35, 173, 118, 0.22);
    border-radius: 14px;
    background: rgba(35, 173, 118, 0.1);
    color: var(--sp-success-6);
    font-size: 24px;
  }

  .success-eyebrow {
    margin: 2px 0 4px;
    color: var(--sp-success-6);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.13em;
  }

  .success-head h2 {
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--oauth-text-heading);
    font-size: 27px;
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 34px;
  }

  .success-description {
    margin: 12px 0 0;
    overflow-wrap: anywhere;
    color: var(--oauth-text-body);
    font-size: 14px;
    line-height: 1.7;
    text-align: left;
  }

  .success-summary {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 20px 0 0;
    padding: 14px;
    border: 1px solid var(--oauth-divider);
    border-radius: 12px;
    background: rgba(var(--oauth-surface-rgb), 0.72);
  }

  .success-summary > div:first-child {
    grid-column: 1 / -1;
  }

  .success-summary div {
    min-width: 0;
  }

  .success-summary dt {
    color: var(--oauth-text-secondary);
    font-size: 12px;
  }

  .success-summary dd {
    display: block;
    max-width: 100%;
    margin: 5px 0 0;
    overflow: visible;
    color: var(--oauth-text-heading);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
    white-space: normal;
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;

    &.active {
      border: 1px solid rgba(35, 173, 118, 0.2);
      background: rgba(35, 173, 118, 0.1);
      color: var(--sp-success-6);
    }

    &.pending {
      border: 1px solid rgba(214, 138, 0, 0.22);
      background: rgba(214, 138, 0, 0.1);
      color: var(--sp-warning-6);
    }
  }

  .next-steps {
    margin-top: 16px;
    padding: 12px 14px;
    border: 1px solid var(--oauth-divider);
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(26, 122, 252, 0.055), rgba(13, 85, 216, 0.025));
    text-align: left;

    strong {
      display: block;
      color: var(--oauth-text-heading);
      font-size: 13px;
    }

    p {
      margin: 5px 0 0;
      color: var(--oauth-text-body);
      font-size: 13px;
      line-height: 1.65;
    }
  }

  .success-action {
    margin-top: 18px;
  }

  .success-footnote {
    margin: 10px 0 0;
    overflow-wrap: anywhere;
    color: var(--oauth-text-secondary);
    font-size: 12px;
    line-height: 1.6;
    text-align: left;
  }

  @media (max-width: 420px) {
    .success-summary {
      grid-template-columns: 1fr;
    }
  }
</style>
