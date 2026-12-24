<template>
  <router-view v-slot="{ Component, route }">
    <SpPageCard
      class="layout-card-auto"
      :title="t((route?.meta?.locale as string) || '')"
      :height="route.meta.autoHeight ? 'auto' : 'fixed'"
      :variant="route.meta.layout === 'baseLayout' ? 'plain' : 'card'"
    >
      <template v-if="route?.meta?.backTo" #extra>
        <SpAButton @click="router.push(route.meta.backTo!)">
          <template #icon><SpIcon name="LeftOutlined" /></template>
          返回
        </SpAButton>
      </template>
      <!-- 不包 transition：过渡包裹下旧路由组件滞留 DOM 不卸载（新旧页面实例叠加、串页），
           正确性优先，页面切换不做过渡动画 -->
      <component :is="Component" :key="route.path" />
    </SpPageCard>
  </router-view>
</template>

<script lang="ts" setup>
  // route 取自 router-view 的 v-slot 插槽参数，页面级 layout / autoHeight / backTo opt-in 直接读 meta。
  import { useI18n } from 'vue-i18n';
  import { useRouter } from 'vue-router';
  import { SpPageCard } from '@sparkzxl/ui-components';

  const { t } = useI18n();
  const router = useRouter();
</script>
