<template>
  <SpFooter :title="loginTitle" :links="links" :copyright="`Copyright sparkzxl ${fullYear}`" />
</template>

<script lang="ts" setup>
  import { SpFooter } from '@sparkzxl/ui-components';
  import { appName } from '@/config/app-name';

  defineOptions({ name: 'Footer' });

  const fullYear = new Date().getFullYear();
  const loginTitle = appName;
  const links = [{ label: '隐私政策' }];
</script>
