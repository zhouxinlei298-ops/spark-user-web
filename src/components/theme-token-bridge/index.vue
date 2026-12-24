<template>
  <SpThemeTokenBridge :tokens="tokens" />
</template>

<script lang="ts" setup>
  import { SpThemeTokenBridge } from '@sparkzxl/ui-components';

  defineOptions({ name: 'ThemeTokenBridge' });

  /** 合并后的契约值（--sp-* → 值），由 App.vue 传入。 */
  defineProps<{ tokens?: Record<string, string> }>();
</script>
