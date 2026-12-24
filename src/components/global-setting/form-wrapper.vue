<template>
  <SpAInputNumber
    v-if="type === 'number'"
    :style="{ width: '80px' }"
    size="small"
    :default-value="defaultValue as number"
    @change="handleChange"
  />
  <SpASelect
    v-else-if="type === 'select'"
    :value="defaultValue as string"
    :options="options"
    size="small"
    style="width: 108px"
    @change="handleChange"
  />
  <SpASwitch v-else :default-checked="defaultValue as boolean" size="small" @change="handleChange" />
</template>

<script lang="ts" setup>
  const props = defineProps({
    type: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      default: '',
    },
    defaultValue: {
      type: [String, Boolean, Number],
      default: '',
    },
    options: {
      type: Array as PropType<{ label: string; value: string }[]>,
      default: () => [],
    },
  });
  const emit = defineEmits(['inputChange']);
  const handleChange = (value: unknown) => {
    emit('inputChange', {
      value,
      key: props.name,
    });
  };
</script>
