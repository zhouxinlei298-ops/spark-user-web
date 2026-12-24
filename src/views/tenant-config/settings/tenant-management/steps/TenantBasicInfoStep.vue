<template>
  <SpAFormItem
    name="tenantId"
    label="租户ID"
    :rules="[{ pattern: /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, message: '租户ID仅允许字母或数字开头，可含字母、数字、下划线、中划线' }]"
  >
    <SpAInput v-model:value="form.tenantId" :max-length="100" placeholder="留空自动生成" />
  </SpAFormItem>
  <SpAFormItem name="name" label="租户名称" :rules="[{ required: true, whitespace: true, message: '请填写租户名称' }]">
    <SpAInput v-model:value="form.name" :max-length="100" />
  </SpAFormItem>
  <SpAFormItem name="contact" label="联系人">
    <SpAInput v-model:value="form.contact" :max-length="64" />
  </SpAFormItem>
  <SpAFormItem name="phoneNumber" label="手机号">
    <SpAInput v-model:value="form.phoneNumber" :max-length="32" />
  </SpAFormItem>
  <SpAFormItem name="expirationDateTime" label="过期时间">
    <SpADatePicker v-model:value="form.expirationDateTime" show-time value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
  </SpAFormItem>
  <SpAFormItem name="status" label="状态">
    <SpASwitch v-model:checked="form.status" checked-children="启用" un-checked-children="禁用" />
  </SpAFormItem>
</template>

<script lang="ts" setup>
  import { inject } from 'vue';
  import type { TenantBootstrapForm } from '../types';

  const form = inject<TenantBootstrapForm>('tenantBootstrapForm')!;
</script>
