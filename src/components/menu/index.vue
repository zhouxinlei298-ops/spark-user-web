<template>
  <SpMenu :items="items" :selected-key="selectedKey" @select="handleSelect" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { getLeafRoute, SpMenu, type SpMenuItem } from '@sparkzxl/ui-components';

  withDefaults(
    defineProps<{
      items?: SpMenuItem[];
    }>(),
    {
      items: () => [],
    },
  );

  const route = useRoute();
  const router = useRouter();

  const selectedKey = computed(() => {
    const targetRoute = getLeafRoute(route);
    return targetRoute?.name !== undefined && targetRoute.meta?.hideInMenu !== true ? String(targetRoute.name) : undefined;
  });

  const handleSelect = (item: SpMenuItem) => {
    if (item.name !== undefined) router.push({ name: item.name });
  };
</script>
