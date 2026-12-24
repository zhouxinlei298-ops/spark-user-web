<template>
  <section class="application-verification-policy">
    <div class="section-heading">
      <div>
        <h3>附加验证策略</h3>
        <SpATypographyText>配置该应用登录后的附加验证触发条件和可用方式。</SpATypographyText>
      </div>
      <SpAButton type="primary" :loading="saving" @click="validateAndSubmit">
        <template #icon><SpIcon name="icon-save" /></template>
        保存附加验证策略
      </SpAButton>
    </div>
    <SpAlert
      type="info"
      :show-icon="true"
      class="policy-alert"
      title="管理 0020 迁移后的应用附加验证策略。旧 sys_application_mfa 的通道优先级已转换为允许方式与默认方式，不再按场景拆分。"
    />

    <SpAForm ref="formRef" :model="form" layout="vertical" class="policy-form">
      <div class="policy-grid">
        <SpAFormItem name="enabled" label="启用附加验证">
          <SpASpace>
            <SpASwitch v-model:checked="form.enabled" />
            <SpATypographyText>关闭后该应用不触发附加验证</SpATypographyText>
          </SpASpace>
        </SpAFormItem>

        <SpAFormItem name="triggerMode" label="触发条件" :rules="[{ required: true, message: '请选择触发条件' }]">
          <SpASelect v-model:value="form.triggerMode" placeholder="请选择触发条件" :options="TRIGGER_MODE_OPTIONS" />
        </SpAFormItem>
      </div>

      <SpAFormItem
        v-if="form.triggerMode === 'ON_SENSITIVE'"
        name="triggerScopes"
        label="敏感 Scope"
        :rules="[{ required: true, type: 'array', message: '请至少选择一个 Scope' }]"
      >
        <SpASelect
          v-model:value="form.triggerScopes"
          mode="tags"
          show-search
          :max-tag-count="6"
          placeholder="命中这些 Scope 才触发附加验证"
          :options="triggerScopeOptions"
        />
      </SpAFormItem>

      <div class="policy-grid">
        <SpAFormItem
          name="allowedVerificationMethods"
          label="允许的验证方式"
          :rules="[{ required: true, type: 'array', min: 1, message: '请至少选择一种验证方式' }]"
        >
          <SpASelect
            v-model:value="form.allowedVerificationMethods"
            mode="multiple"
            placeholder="可同时配置 TOTP 与短信"
            :options="METHOD_OPTIONS"
          />
        </SpAFormItem>

        <SpAFormItem name="defaultVerificationMethod" label="默认验证方式" :rules="[{ required: true, message: '请选择默认验证方式' }]">
          <SpASelect v-model:value="form.defaultVerificationMethod" placeholder="默认下发的方式" :options="allowedMethodOptions" />
        </SpAFormItem>
      </div>

      <div class="policy-grid">
        <SpAFormItem name="userChoiceAllowed" label="允许用户切换方式">
          <SpASpace>
            <SpASwitch v-model:checked="form.userChoiceAllowed" :disabled="form.allowedVerificationMethods.length < 2" />
            <SpATypographyText>仅在配置了多个验证方式时生效</SpATypographyText>
          </SpASpace>
        </SpAFormItem>

        <SpAFormItem
          name="targetAcr"
          label="目标 ACR"
          :rules="form.triggerMode === 'ON_HIGH_ACR' ? [{ required: true, message: '请选择目标等级' }] : []"
        >
          <SpASelect v-model:value="form.targetAcr" placeholder="默认 MFA" allow-clear :options="TARGET_ACR_OPTIONS" />
        </SpAFormItem>
      </div>

      <div class="policy-grid">
        <SpAFormItem name="enrollmentGuidanceMessage" label="未绑定引导文案">
          <SpATextarea
            v-model:value="form.enrollmentGuidanceMessage"
            placeholder="未配置时使用产品内置默认文案"
            :auto-size="{ minRows: 2, maxRows: 4 }"
            :max-length="512"
            show-count
          />
        </SpAFormItem>
        <SpAFormItem name="enrollmentGuidanceUrl" label="未绑定引导地址">
          <SpAInput v-model:value="form.enrollmentGuidanceUrl" placeholder="/personal/setting 或 https://..." allow-clear />
        </SpAFormItem>
      </div>

      <SpATypographyText class="policy-note">
        TOTP 满足 MFA-Strong；短信仅满足 MFA。第一版不迁移旧 remember_device，可信设备固定关闭。
      </SpATypographyText>
    </SpAForm>
  </section>
</template>

<script setup lang="ts">
  import { computed, reactive, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    getApplicationVerificationPolicy,
    oauthScopeList,
    updateApplicationVerificationPolicy,
    type ApplicationVerificationPolicyRequest,
  } from '@/api/application';

  const props = defineProps<{ open?: boolean; data?: string }>();
  const formRef = ref();
  const saving = ref(false);
  const oauthScopes = ref<Array<{ scopeCode: string; scopeName: string }>>([]);
  const form = reactive<ApplicationVerificationPolicyRequest>({
    appId: '',
    enabled: false,
    triggerMode: 'ALWAYS',
    triggerScopes: [],
    allowedVerificationMethods: ['TOTP'],
    defaultVerificationMethod: 'TOTP',
    userChoiceAllowed: false,
    targetAcr: undefined,
    enrollmentGuidanceMessage: undefined,
    enrollmentGuidanceUrl: undefined,
  });

  const TRIGGER_MODE_OPTIONS = [
    { value: 'ALWAYS', label: '总是触发' },
    { value: 'ON_SENSITIVE', label: '命中敏感 Scope' },
    { value: 'ON_HIGH_ACR', label: '请求高 ACR' },
  ];

  const METHOD_OPTIONS = [
    { value: 'TOTP', label: 'TOTP（满足 MFA-Strong）' },
    { value: 'SMS_OTP', label: '短信验证码（仅满足 MFA）' },
  ];

  const TARGET_ACR_OPTIONS = [
    { value: 'urn:spark-iam:acr:mfa', label: 'MFA' },
    { value: 'urn:spark-iam:acr:mfa-strong', label: 'MFA-Strong（排除短信单方式）' },
  ];

  const allowedMethodOptions = computed(() => METHOD_OPTIONS.filter((item) => form.allowedVerificationMethods.includes(item.value)));

  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const triggerScopeOptions = computed(() =>
    oauthScopes.value.map((scope) => ({ value: scope.scopeCode, label: `${scope.scopeName}（${scope.scopeCode}）` })),
  );

  const resetForm = () => {
    form.appId = props.data || '';
    form.enabled = false;
    form.triggerMode = 'ALWAYS';
    form.triggerScopes = [];
    form.allowedVerificationMethods = ['TOTP'];
    form.defaultVerificationMethod = 'TOTP';
    form.userChoiceAllowed = false;
    form.targetAcr = undefined;
    form.enrollmentGuidanceMessage = undefined;
    form.enrollmentGuidanceUrl = undefined;
  };

  const loadScopes = async () => {
    try {
      const list = await oauthScopeList({ status: true });
      oauthScopes.value = (list || []).map((scope: any) => ({
        scopeCode: scope.scopeCode,
        scopeName: scope.scopeName,
      }));
    } catch {
      oauthScopes.value = [];
    }
  };

  const load = async () => {
    resetForm();
    if (!props.data) return;
    try {
      const policy = await getApplicationVerificationPolicy(props.data);
      if (!policy) return;
      form.appId = policy.appId || props.data;
      form.enabled = Boolean(policy.enabled);
      form.triggerMode = policy.triggerMode || 'ALWAYS';
      form.triggerScopes = [...(policy.triggerScopes || [])];
      form.allowedVerificationMethods = [...(policy.allowedVerificationMethods || ['TOTP'])];
      form.defaultVerificationMethod = policy.defaultVerificationMethod || form.allowedVerificationMethods[0];
      form.userChoiceAllowed = Boolean(policy.userChoiceAllowed);
      form.targetAcr = policy.targetAcr;
      form.enrollmentGuidanceMessage = policy.enrollmentGuidanceMessage;
      form.enrollmentGuidanceUrl = policy.enrollmentGuidanceUrl;
    } catch {
      Message.error('加载应用附加验证策略失败');
    }
  };

  const validateAndSubmit = async (): Promise<boolean> => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    if (!form.appId) return false;
    if (!form.allowedVerificationMethods.includes(form.defaultVerificationMethod)) {
      Message.warning('默认验证方式必须包含在允许方式中');
      return false;
    }
    saving.value = true;
    try {
      await updateApplicationVerificationPolicy({
        ...form,
        triggerScopes: form.triggerMode === 'ON_SENSITIVE' ? form.triggerScopes : [],
        targetAcr: form.triggerMode === 'ON_HIGH_ACR' ? form.targetAcr : form.targetAcr || undefined,
        userChoiceAllowed: form.allowedVerificationMethods.length > 1 && form.userChoiceAllowed,
      });
      Message.success('附加验证策略已保存');
      await load();
      return true;
    } catch {
      Message.error('保存失败，请重试');
      return false;
    } finally {
      saving.value = false;
    }
  };

  defineExpose({ validateAndSubmit });

  watch(
    () => [props.open, props.data],
    ([open]) => {
      if (open) {
        load();
        loadScopes();
      }
    },
    { immediate: true },
  );

  watch(
    () => form.allowedVerificationMethods,
    (methods) => {
      if (!methods.includes(form.defaultVerificationMethod)) {
        form.defaultVerificationMethod = methods[0] || '';
      }
      if (methods.length < 2) {
        form.userChoiceAllowed = false;
      }
    },
    { deep: true },
  );
</script>

<style scoped lang="less">
  .application-verification-policy {
    margin-bottom: 20px;
  }

  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;

    h3 {
      margin: 0 0 4px;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }

  .policy-alert {
    margin-bottom: 16px;
  }

  .policy-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 24px;
  }

  .policy-note {
    display: block;
    margin-top: -4px;
  }

  @media (max-width: 900px) {
    .section-heading {
      flex-direction: column;
    }

    .policy-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
