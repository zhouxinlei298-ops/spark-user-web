<template>
  <SpAFormItem name="ossMode" label="文件存储">
    <SpARadioGroup v-model:value="form.ossMode" :options="ossModeOptions" />
  </SpAFormItem>

  <SpAFormItem v-if="form.ossMode === 'PLATFORM'" name="platformBinding" label="平台默认" required>
    <SpASelect v-model:value="form.platformBinding" :options="platformOptions" placeholder="请选择平台默认授权" />
  </SpAFormItem>

  <SpAFormItem
    v-else-if="form.ossMode === 'SELECTED'"
    name="selectedBindings"
    label="存储授权"
    required
    :rules="[{ required: true, type: 'array', min: 1, message: '请选择至少一项' }]"
  >
    <SpASelect v-model:value="form.selectedBindings" mode="multiple" :options="selectableOptions" placeholder="请选择配置和发布目标" />
  </SpAFormItem>

  <SpAlert v-else type="warning" show-icon title="不初始化OSS授权时，新租户不能上传附件。" />
</template>

<script lang="ts" setup>
  import type { TenantBootstrapForm } from '../types';

  const form = inject<TenantBootstrapForm>('tenantBootstrapForm')!;
  defineProps<{
    ossModeOptions: { label: string; value: string }[];
    platformOptions: { value: string; label: string }[];
    selectableOptions: { value: string; label: string }[];
  }>();
</script>
