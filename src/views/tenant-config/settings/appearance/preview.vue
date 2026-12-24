<template>
  <OauthStage v-if="appearance" class="preview-stage" :preview-appearance="appearance">
    <AuthPageReadonlyForm :page="pageKind" />
  </OauthStage>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { useRoute } from 'vue-router';
  import OauthStage from '@/components/oauth-stage/index.vue';
  import { previewTenantAuthPage } from '@/api/tenant-auth-page';
  import type { AuthPageAppearance } from '@/api/public-auth';
  import AuthPageReadonlyForm from './module/AuthPageReadonlyForm.vue';

  const route = useRoute();
  const appearance = ref<AuthPageAppearance>();
  const pageKind = computed(() => String(route.params.page || 'login'));

  onMounted(async () => {
    appearance.value = await previewTenantAuthPage(pageKind.value);
  });
</script>

<style lang="less" scoped>
  // 预览路由嵌在管理台 Card 内：不再按整屏 100vh 占高，改为填满 Card 内容区并在内部滚动，
  // 避免固定多出约 240px 并把注册/忘记密码页底部裁掉（审计 §五）。
  .oauth-login.preview-stage {
    height: 100%;
    min-height: 0;
    overflow: auto;
  }
</style>
