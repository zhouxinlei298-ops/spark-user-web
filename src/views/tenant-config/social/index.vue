<template>
  <div class="social-management">
    <router-view v-slot="{ Component, route }">
      <component :is="Component" :key="route.fullPath" />
    </router-view>
  </div>
</template>

<script lang="ts" setup></script>

<style scoped lang="less">
  .container {
    padding: 0 20px 20px 20px;
  }

  .operations {
    display: flex;
  }
</style>
