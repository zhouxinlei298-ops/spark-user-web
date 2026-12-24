<template>
  <SpTopMenu :items="menuItems" :active-name="activeName" @select="emit('select', $event as unknown as RouteRecordRaw)" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import type { RouteRecordRaw } from 'vue-router';
  import { SpTopMenu, type SpMenuItem } from '@sparkzxl/ui-components';

  defineOptions({ name: 'TopMenu' });

  const props = withDefaults(
    defineProps<{
      items?: RouteRecordRaw[];
      activeName?: string;
    }>(),
    {
      items: () => [],
      activeName: undefined,
    },
  );

  const emit = defineEmits<{
    select: [item: RouteRecordRaw];
  }>();

  const menuItems = computed(() => props.items as unknown as SpMenuItem[]);
</script>
