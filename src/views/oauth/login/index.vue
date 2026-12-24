<template>
  <OauthStage>
    <div class="login-card">
      <LoginForm :app-name="appName" :master-tenant="isMasterTenant(route.params.tenant)" @app-loaded="handleAppLoaded" />
    </div>
  </OauthStage>
</template>

<script lang="ts" setup>
  import { isMasterTenant } from '@/config/tenant-auth.config';
  import { useRoute } from 'vue-router';
  import LoginForm from './module/LoginForm.vue';

  const route = useRoute();
  const appName = ref('');

  const handleAppLoaded = (name: string) => {
    appName.value = name;
  };
</script>

<style lang="less" scoped>
  .login-card {
    width: min(100%, 452px);
    padding: 0;
    box-sizing: border-box;
    animation: login-card-in 0.5s cubic-bezier(0.21, 0.61, 0.35, 1) both;
  }

  @keyframes login-card-in {
    from {
      opacity: 0;
      transform: translateY(12px);
    }

    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .login-card {
      animation: none;
    }
  }
</style>
