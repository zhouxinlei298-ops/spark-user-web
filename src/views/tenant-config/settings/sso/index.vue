<template>
  <div class="sso-page">
    <SpAlert
      type="info"
      :show-icon="true"
      title="未配置时继承部署默认值（空闲 30 分钟、最长 8 小时）。租户值不得突破部署硬上限，否则保存将被拒绝。"
    />

    <SpASpin :spinning="Boolean(loading)" style="display: block">
      <SpAForm ref="formRef" :model="form" layout="vertical" class="sso-form">
        <SpAFormItem name="enabled" label="SSO 状态">
          <SpASwitch v-model:checked="form.enabled" checked-children="启用" un-checked-children="停用" />
        </SpAFormItem>
        <div class="form-grid">
          <SpAFormItem
            name="idleTimeoutSeconds"
            label="空闲超时（秒）"
            :rules="[{ required: true, type: 'number', min: 60, max: 86400, message: '请输入 60 到 86400 的秒数' }]"
          >
            <SpAInputNumber v-model:value="form.idleTimeoutSeconds" :min="60" :max="86400" :step="60" suffix="秒" placeholder="1800" />
          </SpAFormItem>
          <SpAFormItem
            name="maxLifetimeSeconds"
            label="最大生命周期（秒）"
            :rules="[{ required: true, type: 'number', min: 60, max: 86400, message: '请输入 60 到 86400 的秒数' }]"
          >
            <SpAInputNumber v-model:value="form.maxLifetimeSeconds" :min="60" :max="86400" :step="60" suffix="秒" placeholder="28800" />
          </SpAFormItem>
        </div>
        <SpAlert v-if="rangeError" type="error" :show-icon="true" title="空闲超时不得大于最大生命周期" />
      </SpAForm>
    </SpASpin>

    <div class="modal-actions">
      <SpAPopconfirm
        v-if="policyId"
        title="删除后将回退到部署默认值，是否继续？"
        :ok-button-props="DANGER_OK_BUTTON_PROPS"
        ok-text="删除策略"
        @confirm="remove"
      >
        <SpAButton danger>删除策略</SpAButton>
      </SpAPopconfirm>
      <SpASpace>
        <SpAButton @click="goOverview">取消</SpAButton>
        <SpAButton type="primary" :loading="saving" @click="save">保存</SpAButton>
      </SpASpace>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, reactive, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { useRouter } from 'vue-router';
  import { message as Message } from 'antdv-next';
  import {
    deleteTenantSsoPolicy,
    listTenantSsoPolicies,
    saveTenantSsoPolicy,
    updateTenantSsoPolicy,
    type TenantSsoPolicyRequest,
  } from '@/api/tenant';

  const router = useRouter();
  const formRef = ref();
  const loading = ref(false);
  const saving = ref(false);
  const policyId = ref<number>();
  const rangeError = ref(false);

  const form = reactive<TenantSsoPolicyRequest>({
    idleTimeoutSeconds: 1800,
    maxLifetimeSeconds: 28800,
    enabled: true,
  });

  const resetForm = () => {
    policyId.value = undefined;
    form.idleTimeoutSeconds = 1800;
    form.maxLifetimeSeconds = 28800;
    form.enabled = true;
    rangeError.value = false;
  };

  const load = async () => {
    loading.value = true;
    try {
      resetForm();
      const policies = await listTenantSsoPolicies();
      const policy = policies[0];
      if (!policy) return;
      policyId.value = policy.id;
      form.idleTimeoutSeconds = policy.idleTimeoutSeconds;
      form.maxLifetimeSeconds = policy.maxLifetimeSeconds;
      form.enabled = policy.enabled;
    } finally {
      loading.value = false;
    }
  };

  const save = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    rangeError.value = (form.idleTimeoutSeconds ?? 0) > (form.maxLifetimeSeconds ?? 0);
    if (rangeError.value) return;
    saving.value = true;
    try {
      const request = { ...form, id: policyId.value };
      const action = policyId.value ? updateTenantSsoPolicy : saveTenantSsoPolicy;
      await action(request);
      Message.success('SSO 会话策略已保存');
      await load();
    } finally {
      saving.value = false;
    }
  };

  const remove = async () => {
    if (!policyId.value) return;
    await deleteTenantSsoPolicy(policyId.value);
    Message.success('SSO 会话策略已删除，回退到部署默认值');
    await load();
  };

  const goOverview = () => {
    router.push({ name: 'TenantSettingsOverview' });
  };

  onMounted(load);
</script>

<style scoped lang="less">
  .sso-form {
    margin-top: 16px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .modal-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
  }

  @media (max-width: 640px) {
    .form-grid {
      grid-template-columns: 1fr;
      gap: 0;
    }
  }
</style>
