<template>
  <section class="application-security-policy">
    <div class="section-heading">
      <SpATypography>
        <SpATypographyTitle :level="3">应用认证防护</SpATypographyTitle>
        <SpATypographyText> 客户端认证和资源拥有者凭据认证共用此策略，但分别独立计数；IP 规则使用每行一个 CIDR。 </SpATypographyText>
      </SpATypography>
      <SpASpace>
        <SpATooltip title="清除当前应用客户端的认证失败窗口和锁定状态">
          <SpAPopconfirm title="确认解除当前应用的客户端认证锁定？" @confirm="unlock">
            <SpAButton class="warning-text" :loading="unlocking">
              <template #icon><SpIcon name="icon-unlock" /></template>
              解除锁定
            </SpAButton>
          </SpAPopconfirm>
        </SpATooltip>
        <SpAButton type="primary" :loading="saving" @click="save">
          <template #icon><SpIcon name="icon-save" /></template>
          保存防护策略
        </SpAButton>
      </SpASpace>
    </div>

    <SpAForm ref="formRef" :model="form" layout="vertical" class="policy-form">
      <div class="policy-grid">
        <SpAFormItem
          name="clientAuthMaxAttempts"
          label="客户端认证最大失败次数"
          :rules="[{ required: true, type: 'number', min: 1, max: 100, message: '请输入 1 到 100 的整数' }]"
        >
          <SpASpaceCompact class="policy-compact">
            <SpAInputNumber v-model:value="form.clientAuthMaxAttempts" class="policy-compact__number" :min="1" :max="100" />
            <SpASpaceAddon>次</SpASpaceAddon>
          </SpASpaceCompact>
        </SpAFormItem>
        <SpAFormItem
          name="credentialAuthMaxAttempts"
          label="资源拥有者凭据最大失败次数"
          :rules="[{ required: true, type: 'number', min: 1, max: 100, message: '请输入 1 到 100 的整数' }]"
        >
          <SpASpaceCompact class="policy-compact">
            <SpAInputNumber v-model:value="form.credentialAuthMaxAttempts" class="policy-compact__number" :min="1" :max="100" />
            <SpASpaceAddon>次</SpASpaceAddon>
          </SpASpaceCompact>
        </SpAFormItem>
        <SpAFormItem
          name="lockDurationSeconds"
          label="锁定时长"
          :rules="[{ required: true, type: 'number', min: 1, max: 86400, message: '请输入 1 到 86400 的整数' }]"
        >
          <SpASpaceCompact class="policy-compact">
            <SpAInputNumber v-model:value="form.lockDurationSeconds" class="policy-compact__number" :min="1" :max="86400" />
            <SpASpaceAddon>秒</SpASpaceAddon>
          </SpASpaceCompact>
        </SpAFormItem>
        <SpAFormItem
          name="attemptWindowSeconds"
          label="失败统计窗口"
          :rules="[{ required: true, type: 'number', min: 1, max: 86400, message: '请输入 1 到 86400 的整数' }]"
        >
          <SpASpaceCompact class="policy-compact">
            <SpAInputNumber v-model:value="form.attemptWindowSeconds" class="policy-compact__number" :min="1" :max="86400" />
            <SpASpaceAddon>秒</SpASpaceAddon>
          </SpASpaceCompact>
        </SpAFormItem>
      </div>
      <div class="policy-grid">
        <SpAFormItem name="ipAllowlist" label="IP 白名单">
          <SpATextarea v-model:value="form.ipAllowlist" placeholder="192.0.2.0/24\n2001:db8::/32" :auto-size="{ minRows: 3, maxRows: 6 }" />
        </SpAFormItem>
        <SpAFormItem name="ipBlocklist" label="IP 黑名单">
          <SpATextarea v-model:value="form.ipBlocklist" placeholder="198.51.100.0/24" :auto-size="{ minRows: 3, maxRows: 6 }" />
        </SpAFormItem>
      </div>
    </SpAForm>
  </section>
</template>

<script setup lang="ts">
  import { reactive, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    listApplicationSecurityPolicies,
    saveApplicationSecurityPolicy,
    unlockApplicationSecurityPolicy,
    updateApplicationSecurityPolicy,
    type ApplicationSecurityPolicyRequest,
  } from '@/api/application';

  const props = defineProps<{ open: boolean; data: string }>();
  const formRef = ref();
  const saving = ref(false);
  const unlocking = ref(false);
  const policyId = ref<number>();
  const form = reactive({
    clientAuthMaxAttempts: 5,
    credentialAuthMaxAttempts: 5,
    attemptWindowSeconds: 900,
    lockDurationSeconds: 900,
    ipAllowlist: '',
    ipBlocklist: '',
  });

  const formatCidrLines = (value?: string) => {
    if (!value) return '';
    try {
      const values = JSON.parse(value);
      return Array.isArray(values) ? values.join('\n') : '';
    } catch {
      return '';
    }
  };

  const toCidrJson = (value: string) => {
    const cidrs = value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    return cidrs.length ? JSON.stringify(cidrs) : undefined;
  };

  const load = async () => {
    if (!props.open || !props.data) return;
    const policies = await listApplicationSecurityPolicies(props.data);
    const policy = policies[0];
    policyId.value = policy?.id;
    form.clientAuthMaxAttempts = policy?.clientAuthMaxAttempts ?? 5;
    form.credentialAuthMaxAttempts = policy?.credentialAuthMaxAttempts ?? 5;
    form.attemptWindowSeconds = policy?.attemptWindowSeconds ?? 900;
    form.lockDurationSeconds = policy?.lockDurationSeconds ?? 900;
    form.ipAllowlist = formatCidrLines(policy?.ipAllowlist);
    form.ipBlocklist = formatCidrLines(policy?.ipBlocklist);
  };

  const submit = async (): Promise<boolean> => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    try {
      const request: ApplicationSecurityPolicyRequest = {
        id: policyId.value,
        appId: props.data,
        clientAuthMaxAttempts: form.clientAuthMaxAttempts,
        credentialAuthMaxAttempts: form.credentialAuthMaxAttempts,
        attemptWindowSeconds: form.attemptWindowSeconds,
        lockDurationSeconds: form.lockDurationSeconds,
        ipAllowlist: toCidrJson(form.ipAllowlist),
        ipBlocklist: toCidrJson(form.ipBlocklist),
      };
      const savePolicy = policyId.value ? updateApplicationSecurityPolicy : saveApplicationSecurityPolicy;
      await savePolicy(request);
      await load();
      return true;
    } catch {
      return false;
    }
  };

  const save = async () => {
    saving.value = true;
    try {
      const ok = await submit();
      if (ok) {
        Message.success('认证防护策略已保存');
      } else {
        Message.error('保存失败，请重试');
      }
    } finally {
      saving.value = false;
    }
  };

  defineExpose({ validateAndSubmit: submit });

  const unlock = async () => {
    unlocking.value = true;
    try {
      await unlockApplicationSecurityPolicy(props.data);
      Message.success('客户端认证锁定已解除');
    } finally {
      unlocking.value = false;
    }
  };

  watchEffect(() => {
    if (props.open) load();
  });
</script>

<style scoped lang="less">
  .application-security-policy {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--sp-color-border-default);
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

  .policy-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .policy-compact {
    width: 100%;
  }
  .policy-compact__number {
    flex: 1;
    width: auto;
    min-width: 0;
  }

  @media (max-width: 768px) {
    .section-heading {
      flex-direction: column;
    }

    .policy-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
