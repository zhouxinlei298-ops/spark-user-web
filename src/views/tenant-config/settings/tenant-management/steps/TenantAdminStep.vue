<template>
  <SpAFormItem name="adminUsername" label="管理员账号" :rules="[{ required: true, whitespace: true, message: '请填写管理员账号' }]">
    <SpAInput v-model:value="form.adminUsername" autocomplete="off" :max-length="64" />
  </SpAFormItem>
  <SpAFormItem
    name="adminPassword"
    label="初始密码"
    :rules="[
      { required: true, whitespace: true, message: '请填写初始密码' },
      {
        validator: validatePasswordStrength,
        trigger: 'blur',
      },
    ]"
  >
    <SpAInputPassword v-model:value="form.adminPassword" autocomplete="new-password" placeholder="至少12位，含大小写字母、数字和特殊字符" />
    <PasswordStrengthMeter :password="form.adminPassword" :min-length="12" require-upper-lower require-special />
  </SpAFormItem>
  <SpAlert type="warning" show-icon title="初始密码只在提交时传给后端，不会在预览中回显，也不会写入请求日志。" />
</template>

<script lang="ts" setup>
  import { inject } from 'vue';
  import PasswordStrengthMeter from '@/components/PasswordStrengthMeter/index.vue';
  import type { TenantBootstrapForm } from '../types';

  const form = inject<TenantBootstrapForm>('tenantBootstrapForm')!;

  // 与后端 TenantBootstrapPlanService.validatePassword 同口径：≥12位，含大小写字母、数字、特殊字符
  const validatePasswordStrength = async (_rule: unknown, value: string) => {
    const password = String(value || '');
    if (!password) return;
    if (password.length < 12) throw new Error('初始密码至少12位');
    const strong = /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
    if (!strong) throw new Error('初始密码必须包含大小写字母、数字和特殊字符');
  };
</script>
