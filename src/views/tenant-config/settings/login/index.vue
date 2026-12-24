<template>
  <div class="login-policy">
    <SpASpin :spinning="Boolean(loading)" style="display: block">
      <SpATabs v-model:active-key="activeSection" type="line" :items="settingTabs" destroy-on-hidden>
        <template #contentRender="{ item }">
          <SpAForm v-if="item.key === 'registration'" :model="form" layout="vertical" class="login-form">
            <div class="section-heading">
              <div>
                <h3>注册与登录</h3>
                <p>控制用户如何注册以及可使用的登录方式；本分区独立保存。</p>
              </div>
              <SpAButton
                type="primary"
                :loading="savingSection === 'registration'"
                :disabled="!registrationValid"
                @click="saveRegistration"
              >
                保存注册与登录
              </SpAButton>
            </div>
            <SpAlert
              class="section-alert"
              type="info"
              :show-icon="true"
              title="配置租户的注册、登录、密码重置和会话策略，修改后将立即应用于该租户。"
            />
            <div class="field-grid">
              <SpAFormItem class="field-grid__item" label="注册模式">
                <SpASelect v-model:value="form.registrationMode" :options="registrationModeSelectOptions" />
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="登录方式" required>
                <SpACheckboxGroup v-model:value="allowedLoginMethods" class="field-grid__group" :options="loginMethodOptions" />
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="注册方式" required>
                <SpACheckboxGroup v-model:value="registrationMethods" class="field-grid__group" :options="registrationMethodOptions" />
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="注册用户类型" required>
                <SpASelect v-model:value="form.registrationUserType" placeholder="请选择" :options="registrationUserTypeSelectOptions" />
                <template #extra>公开注册页创建的用户默认使用该类型；非 master 租户固定为系统用户。</template>
              </SpAFormItem>
            </div>
          </SpAForm>

          <SpAForm v-else-if="item.key === 'session'" :model="form" layout="vertical" class="login-form">
            <div class="section-heading">
              <div>
                <h3>密码与会话</h3>
                <p>配置密码找回和登录会话的安全行为；本分区独立保存。</p>
              </div>
              <SpAButton type="primary" :loading="savingSection === 'session'" :disabled="!sessionValid" @click="saveSession">
                保存密码与会话
              </SpAButton>
            </div>
            <div class="field-grid">
              <SpAFormItem class="field-grid__item" label="允许密码重置">
                <SpASwitch v-model:checked="form.passwordResetEnabled" checked-children="允许" un-checked-children="禁止" />
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="密码重置验证方式" required>
                <SpACheckboxGroup v-model:value="passwordResetMethods" class="field-grid__group" :options="verificationMethodOptions" />
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="记住我">
                <SpASwitch v-model:checked="form.rememberMeEnabled" checked-children="允许" un-checked-children="禁止" />
              </SpAFormItem>
              <SpAFormItem v-if="form.rememberMeEnabled" class="field-grid__item" label="最长会话秒数" required>
                <SpAInputNumber
                  v-model:value="form.rememberMeMaxAgeSeconds"
                  :min="60"
                  :max="form.rememberMeMaxAgeSecondsLimit || 0"
                  class="full-width"
                />
                <template #extra>部署上限：{{ form.rememberMeMaxAgeSecondsLimit || '—' }} 秒</template>
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="重置密码后撤销会话">
                <SpASwitch v-model:checked="form.revokeSessionsAfterReset" checked-children="撤销" un-checked-children="保留" />
              </SpAFormItem>
            </div>
          </SpAForm>

          <div v-else class="login-form">
            <div class="section-heading">
              <div>
                <h3>Passkey 依赖方（只读）</h3>
                <p>RP 配置由平台管理员在「平台管理 / Passkey RP 配置」维护，租户侧只读。</p>
              </div>
            </div>
            <SpAlert
              class="section-alert"
              type="info"
              show-icon
              title="Passkey 需同时满足「登录方式包含 passkey」与本配置启用，用户才可以使用 Passkey 登录。"
            />
            <div class="field-grid">
              <SpAFormItem class="field-grid__item" label="Passkey RP 状态">
                <SpATag :color="form.passkeyRpEnabled ? 'success' : 'default'">
                  {{ form.passkeyRpEnabled ? '已启用' : '未启用' }}
                </SpATag>
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="RP ID">
                <span>{{ form.passkeyRpId || '—' }}</span>
              </SpAFormItem>
              <SpAFormItem class="field-grid__item" label="Origins">
                <SpASpace v-if="passkeyRpOrigins.length" wrap>
                  <SpATag v-for="origin in passkeyRpOrigins" :key="origin">{{ origin }}</SpATag>
                </SpASpace>
                <span v-else>—</span>
              </SpAFormItem>
            </div>
          </div>
        </template>
      </SpATabs>
    </SpASpin>
  </div>
</template>

<script setup lang="ts">
  import {
    getTenantLoginPolicyOptions,
    getTenantLoginPolicy,
    saveTenantLoginPolicy,
    type TenantRegistrationModeOption,
    type TenantRegistrationUserTypeOption,
    type TenantLoginMethodOption,
    type TenantLoginPolicy,
    type TenantLoginPolicySaveCommand,
  } from '@/api/tenant-login-policy';
  import { message as Message } from 'antdv-next';

  type SavingSection = 'registration' | 'session' | '';

  const loading = ref(false);
  const activeSection = ref('registration');
  const settingTabs = [
    { key: 'registration', label: '注册与登录' },
    { key: 'session', label: '密码与会话' },
    { key: 'passkey', label: 'Passkey' },
  ];
  const savingSection = ref<SavingSection>('');
  /**
   * 注册模式、登录、注册、重置验证方式与注册用户类型的可选项、以及保存时使用的白名单，
   * 全部来自服务端契约。
   *
   * <p>选项加载失败时目录为空：勾选项无法渲染、保存按钮保持禁用，避免用不完整的白名单
   * 覆盖服务端策略。</p>
   */
  const registrationModeOptions = ref<TenantRegistrationModeOption[]>([]);
  const registrationUserTypeOptions = ref<TenantRegistrationUserTypeOption[]>([]);
  const methodCatalog = ref<TenantLoginMethodOption[]>([]);
  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const registrationModeSelectOptions = computed(() =>
    registrationModeOptions.value.map((mode) => ({
      value: mode.value,
      label: `${mode.displayName}${mode.runtimeEnabled ? '' : '（本期未启用）'}`,
      disabled: !mode.runtimeEnabled,
    })),
  );
  const registrationUserTypeSelectOptions = computed(() =>
    registrationUserTypeOptions.value.map((item) => ({ value: item.value, label: item.displayName })),
  );
  const loginMethodValues = computed(() => methodCatalog.value.filter((item) => item.loginEnabled).map((item) => item.value));
  const registrationMethodValues = computed(() => methodCatalog.value.filter((item) => item.registrationEnabled).map((item) => item.value));
  const verificationMethodValues = computed(() => methodCatalog.value.filter((item) => item.verificationEnabled).map((item) => item.value));
  const toCheckboxOptions = (values: string[]) =>
    values.map((value) => ({
      label: methodCatalog.value.find((item) => item.value === value)?.displayName || value,
      value,
    }));
  const loginMethodOptions = computed(() => toCheckboxOptions(loginMethodValues.value));
  const registrationMethodOptions = computed(() => toCheckboxOptions(registrationMethodValues.value));
  const verificationMethodOptions = computed(() => toCheckboxOptions(verificationMethodValues.value));

  const form = ref<TenantLoginPolicy>({
    registrationMode: 'DISABLED',
    allowedLoginMethods: 'password',
    registrationMethods: 'email',
    registrationUserType: '',
    passwordResetEnabled: false,
    passwordResetMethods: 'email',
    rememberMeEnabled: false,
    rememberMeMaxAgeSeconds: 0,
    revokeSessionsAfterReset: true,
    rememberMeMaxAgeSecondsLimit: 0,
  });
  const allowedLoginMethods = ref<string[]>(['password']);
  const registrationMethods = ref<string[]>(['email']);
  const passwordResetMethods = ref<string[]>(['email']);

  /**
   * 分区独立保存的干净基线：保存命令是整行契约（后端无分区端点），
   * 每个分区保存时以「另一分区的已加载原值」填充未编辑字段，保证两个分区的
   * 未保存修改互不渗透；任一分区保存成功后整行刷新（版本号随之递增）。
   */
  const registrationBaseline = ref({ allowedLoginMethods: 'password', registrationMethods: 'email', registrationUserType: '' });
  const sessionBaseline = ref({
    passwordResetEnabled: false,
    passwordResetMethods: 'email',
    rememberMeEnabled: false,
    rememberMeMaxAgeSeconds: 0,
    revokeSessionsAfterReset: true,
  });
  const currentVersion = ref<number | undefined>(undefined);

  /** 只读的 Passkey origins（服务端返回逗号分隔字符串）。 */
  const passkeyRpOrigins = computed(() =>
    (form.value.passkeyRpOrigins || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

  const registrationValid = computed(
    () =>
      allowedLoginMethods.value.length > 0 &&
      registrationMethods.value.length > 0 &&
      !!registrationUserTypeOptions.value.find((item) => item.value === form.value.registrationUserType),
  );
  const sessionValid = computed(
    () =>
      passwordResetMethods.value.length > 0 &&
      (!form.value.rememberMeEnabled ||
        (form.value.rememberMeMaxAgeSeconds >= 60 && form.value.rememberMeMaxAgeSeconds <= (form.value.rememberMeMaxAgeSecondsLimit || 0))),
  );

  watch(
    () => form.value.rememberMeEnabled,
    (enabled) => {
      const ceiling = form.value.rememberMeMaxAgeSecondsLimit || 0;
      if (enabled) {
        if (form.value.rememberMeMaxAgeSeconds < 60 || form.value.rememberMeMaxAgeSeconds > ceiling) {
          form.value.rememberMeMaxAgeSeconds = ceiling;
        }
      } else {
        form.value.rememberMeMaxAgeSeconds = 0;
      }
    },
  );

  const splitMethods = (value: string | undefined) =>
    (value || '')
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);

  /**
   * 只回填服务端契约认可的方式；契约外的存量值不静默丢弃，而是提示管理员后再移除。
   */
  const knownMethods = (value: string | undefined, allowed: string[], label: string) => {
    const items = splitMethods(value);
    const unknown = items.filter((item) => !allowed.includes(item));
    if (unknown.length) {
      Message.warning(`${label}方式 ${unknown.join('、')} 已不在服务端支持范围内，保存后将被移除`);
    }
    return items.filter((item) => allowed.includes(item));
  };

  const applyPolicy = (policy: TenantLoginPolicy) => {
    form.value = { ...policy };
    allowedLoginMethods.value = knownMethods(policy.allowedLoginMethods, loginMethodValues.value, '登录');
    registrationMethods.value = knownMethods(policy.registrationMethods, registrationMethodValues.value, '注册');
    passwordResetMethods.value = knownMethods(policy.passwordResetMethods, verificationMethodValues.value, '密码重置验证');
    const knownUserTypes = registrationUserTypeOptions.value.map((item) => item.value);
    if (!knownUserTypes.includes(form.value.registrationUserType)) {
      const fallback = registrationUserTypeOptions.value.find((item) => item.defaultOption)?.value || '';
      if (form.value.registrationUserType) {
        Message.warning(
          `注册用户类型 ${form.value.registrationUserType} 已不在服务端支持范围内，保存后将被替换为 ${fallback || '租户默认值'}`,
        );
      }
      form.value.registrationUserType = fallback;
    }
    // 记录分区基线与行版本：分区保存时另一分区按基线原值提交
    registrationBaseline.value = {
      allowedLoginMethods: allowedLoginMethods.value.join(','),
      registrationMethods: registrationMethods.value.join(','),
      registrationUserType: form.value.registrationUserType,
    };
    sessionBaseline.value = {
      passwordResetEnabled: policy.passwordResetEnabled,
      passwordResetMethods: passwordResetMethods.value.join(','),
      rememberMeEnabled: policy.rememberMeEnabled,
      rememberMeMaxAgeSeconds: policy.rememberMeMaxAgeSeconds,
      revokeSessionsAfterReset: policy.revokeSessionsAfterReset,
    };
    currentVersion.value = policy.version;
  };

  const load = async () => {
    loading.value = true;
    try {
      // 选项是勾选与保存白名单的唯一来源，必须与策略一起加载成功才允许编辑。
      const [options, policy] = await Promise.all([getTenantLoginPolicyOptions(), getTenantLoginPolicy()]);
      registrationModeOptions.value = options?.registrationModes || [];
      registrationUserTypeOptions.value = options?.registrationUserTypes || [];
      methodCatalog.value = options?.loginMethods || [];
      applyPolicy(policy);
    } catch {
      registrationModeOptions.value = [];
      registrationUserTypeOptions.value = [];
      methodCatalog.value = [];
      allowedLoginMethods.value = [];
      registrationMethods.value = [];
      passwordResetMethods.value = [];
      Message.error('加载登录策略失败');
    } finally {
      loading.value = false;
    }
  };

  const saveSection = async (section: Exclude<SavingSection, ''>, command: TenantLoginPolicySaveCommand) => {
    savingSection.value = section;
    try {
      await saveTenantLoginPolicy(command);
      Message.success('保存成功');
      await load();
    } catch {
      Message.error('保存失败，请刷新后重试');
    } finally {
      savingSection.value = '';
    }
  };

  const saveRegistration = () => {
    if (!registrationValid.value) {
      Message.warning('登录和注册方式均至少选择一项，且注册用户类型必选');
      return;
    }
    // 只提交本分区编辑值；密码与会话按加载基线原值回填，未保存的改动不会被携带
    saveSection('registration', {
      registrationMode: form.value.registrationMode,
      allowedLoginMethods: allowedLoginMethods.value.join(','),
      registrationMethods: registrationMethods.value.join(','),
      registrationUserType: form.value.registrationUserType,
      ...sessionBaseline.value,
      version: currentVersion.value,
    });
  };

  const saveSession = () => {
    if (!sessionValid.value) {
      Message.warning('密码重置验证方式至少选择一项，会话秒数需在部署上限内');
      return;
    }
    // 只提交本分区编辑值；注册与登录按加载基线原值回填
    saveSection('session', {
      registrationMode: form.value.registrationMode,
      ...registrationBaseline.value,
      passwordResetEnabled: form.value.passwordResetEnabled,
      passwordResetMethods: passwordResetMethods.value.join(','),
      rememberMeEnabled: form.value.rememberMeEnabled,
      rememberMeMaxAgeSeconds: form.value.rememberMeMaxAgeSeconds,
      revokeSessionsAfterReset: form.value.revokeSessionsAfterReset,
      version: currentVersion.value,
    });
  };

  onMounted(load);
</script>

<style scoped lang="less">
  .login-policy {
    width: 100%;
    padding: 4px 0 8px;
  }

  .login-form {
    width: 100%;
  }

  .section-alert {
    margin-bottom: 16px;
  }

  .setting-section {
    padding: 4px 0 20px;
    border-bottom: 1px solid var(--sp-color-fill-selected);
  }

  .setting-section + .setting-section {
    padding-top: 24px;
  }

  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 18px;
  }

  .section-heading h3 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    line-height: 24px;
  }

  .section-heading p {
    margin: 4px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 24px;
    row-gap: 2px;
  }

  .field-grid__item {
    min-width: 0;
  }

  .field-grid__group {
    min-height: 32px;
    align-items: center;
  }

  .full-width {
    width: 100%;
  }

  @media (max-width: 720px) {
    .login-policy {
      padding-top: 0;
    }

    .field-grid {
      grid-template-columns: 1fr;
      column-gap: 0;
    }

    .section-heading {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
