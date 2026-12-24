<template>
  <div class="slot-editor">
    <p class="slot-hint">仅显示 Schema 与组件注册表开放的能力；未知组件、变体和 Props 会被服务端拒绝。</p>
    <section v-for="slot in slotNames" :key="slot" class="slot-group" :aria-label="`${slotLabels[slot] || slot}槽位`">
      <header class="slot-head">
        <span>{{ slotLabels[slot] || slot }}</span>
        <code>{{ slot }}</code>
      </header>
      <p v-if="isDisabled(slot)" class="slot-disabled"> 当前布局没有该渲染区域；保存时会移除 {{ entries(slot).length }} 项组件配置。 </p>
      <template v-else>
        <div v-if="entries(slot).length === 0" class="slot-empty">未配置组件</div>
        <article v-for="(entry, index) in entries(slot)" :key="`${slot}-${entry.component}-${index}`" class="slot-entry">
          <div class="entry-row">
            <SpASelect
              :value="entry.component"
              :options="componentOptions(slot)"
              @change="(value) => changeComponent(slot, index, String(value))"
            />
            <SpASelect
              :value="entry.variant"
              :options="variantOptions(slot, entry.component)"
              @change="(value) => updateEntry(slot, index, { variant: String(value) })"
            />
          </div>
          <div v-if="allowedProps(slot, entry.component).length" class="entry-props">
            <template v-for="prop in allowedProps(slot, entry.component)" :key="prop">
              <SpASelect
                v-if="prop === 'target'"
                :value="entry.props?.target || 'help-center'"
                :options="targetOptions"
                @change="(value) => updateProp(slot, index, prop, String(value))"
              />
              <SpAInput
                v-else
                :value="entry.props?.[prop]"
                :placeholder="prop"
                :max-length="160"
                @update:value="(value) => updateProp(slot, index, prop, String(value))"
              />
            </template>
          </div>
          <footer class="entry-actions">
            <SpAButton size="small" :disabled="index === 0" @click="move(slot, index, index - 1)">上移</SpAButton>
            <SpAButton size="small" :disabled="index === entries(slot).length - 1" @click="move(slot, index, index + 1)">下移</SpAButton>
            <SpAButton size="small" danger :disabled="entry.locked" @click="remove(slot, index)">移除</SpAButton>
          </footer>
        </article>
        <div class="add-row">
          <SpAButton v-for="candidate in availableComponents(slot)" :key="candidate.component" size="small" @click="add(slot, candidate)">
            添加 {{ candidate.component }}
          </SpAButton>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import type { AuthPageCapability, AuthPageSlotItem } from '@/api/tenant-auth-page';

  const props = defineProps<{
    modelValue: Record<string, AuthPageSlotItem[]>;
    components: AuthPageCapability['components'];
    disabledSlots?: string[];
  }>();
  const emit = defineEmits<{ 'update:modelValue': [value: Record<string, AuthPageSlotItem[]>] }>();

  const slotLabels: Record<string, string> = {
    header: '页头',
    aside: '侧栏',
    preForm: '表单前',
    postForm: '表单后',
    footer: '页脚',
  };
  const targetOptions = [
    { label: '帮助中心', value: 'help-center' },
    { label: '服务条款', value: 'terms' },
    { label: '隐私政策', value: 'privacy' },
  ];
  const slotNames = computed(() => Array.from(new Set(props.components.map((item) => item.slot))));
  const isDisabled = (slot: string) => (props.disabledSlots || []).includes(slot);
  const entries = (slot: string) => props.modelValue?.[slot] || [];
  const availableComponents = (slot: string) => props.components.filter((item) => item.slot === slot && item.tenantConfigurable);
  const componentOptions = (slot: string) => availableComponents(slot).map((item) => ({ label: item.component, value: item.component }));
  const definition = (slot: string, component: string) =>
    props.components.find((item) => item.slot === slot && item.component === component);
  const variantOptions = (slot: string, component: string) =>
    (definition(slot, component)?.variants || []).map((value) => ({ label: value, value }));
  const allowedProps = (slot: string, component: string) => definition(slot, component)?.allowedProps || [];

  const emitValue = (slot: string, value: AuthPageSlotItem[]) => {
    emit('update:modelValue', { ...props.modelValue, [slot]: value });
  };
  const add = (slot: string, item: AuthPageCapability['components'][number]) => {
    const entry: AuthPageSlotItem = { component: item.component, variant: item.variants[0] };
    if (item.locked) entry.locked = true;
    emitValue(slot, [...entries(slot), entry]);
  };
  const updateEntry = (slot: string, index: number, patch: Partial<AuthPageSlotItem>) => {
    emitValue(
      slot,
      entries(slot).map((entry, currentIndex) => (currentIndex === index ? { ...entry, ...patch } : entry)),
    );
  };
  const changeComponent = (slot: string, index: number, component: string) => {
    const nextVariant = definition(slot, component)?.variants[0] || '';
    updateEntry(slot, index, { component, variant: nextVariant, props: {} });
  };
  const updateProp = (slot: string, index: number, prop: string, value: string) => {
    emitValue(
      slot,
      entries(slot).map((entry, currentIndex) => {
        if (currentIndex !== index) return entry;
        const nextProps = { ...(entry.props || {}), [prop]: value };
        if (!value) delete nextProps[prop];
        return { ...entry, props: nextProps };
      }),
    );
  };
  const remove = (slot: string, index: number) => {
    if (entries(slot)[index]?.locked) return;
    emitValue(
      slot,
      entries(slot).filter((_, currentIndex) => currentIndex !== index),
    );
  };
  const move = (slot: string, from: number, to: number) => {
    const value = [...entries(slot)];
    if (to < 0 || to >= value.length) return;
    const [item] = value.splice(from, 1);
    value.splice(to, 0, item);
    emitValue(slot, value);
  };
</script>

<style scoped lang="less">
  .slot-editor {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 16px;
  }

  .slot-hint {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .slot-group {
    padding: 12px;
    border: 1px solid var(--sp-color-fill-selected);
    border-radius: 6px;
  }

  .slot-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;

    code {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }
  }

  .slot-empty {
    margin-bottom: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  @media (max-width: 768px) {
    .slot-editor {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .slot-disabled {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 1.6;
  }

  .slot-entry {
    display: grid;
    gap: 8px;
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px dashed var(--sp-color-fill-pressed);
  }

  .entry-row,
  .entry-props,
  .entry-actions,
  .add-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
