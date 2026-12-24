<template>
  <ExceptionResult code="401" :description="translate('exception.result.401.description')" :hint="translate('exception.result.401.hint')">
    <template #actions>
      <SpAButton size="large" @click="back">{{ translate('exception.result.401.back') }}</SpAButton>
      <SpAButton size="large" type="primary" :loading="retryLoading" @click="retryAuthentication">
        {{ translate('exception.result.401.retryAuthentication') }}
      </SpAButton>
    </template>
  </ExceptionResult>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { HOME_ROUTE_NAME } from '@/router/constants';
  import { translate } from '@/locale';
  import { startManagementAuthorization } from '@/utils/oauth-authorization';
  import { consumeManagementReloginRequest } from '@/utils/authorization-recovery-request';
  import ExceptionResult from '../components/ExceptionResult.vue';

  const router = useRouter();
  const retryLoading = ref(false);
  const back = () => {
    router.push({ name: HOME_ROUTE_NAME });
  };
  const retryAuthentication = () => {
    retryLoading.value = true;
    startManagementAuthorization({ forceLogin: true }).catch(() => {
      retryLoading.value = false;
    });
  };

  onMounted(() => {
    // 只消费受控异常页在用户点击时写入的一次性标记；普通访问 /401 不会自动跳转授权。
    if (consumeManagementReloginRequest()) {
      retryAuthentication();
    }
  });
</script>
