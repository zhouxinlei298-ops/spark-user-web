<template>
  <div class="section-heading" :class="{ 'section-heading--compact': compact }">
    <div class="section-copy">
      <h3>{{ title }}</h3>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="section-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script lang="ts" setup>
  /**
   * 用户设置页统一的区块标题。
   *
   * <p>标题/描述/右侧操作三层结构集中在这里维护，避免各区块各写一套标题样式。</p>
   */
  defineProps({
    title: { type: String, required: true },
    description: { type: String, default: '' },
    /** 紧凑模式用于区块内的子分组，仅缩小标题与间距。 */
    compact: { type: Boolean, default: false },
  });
</script>

<style scoped lang="less">
  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0 14px;
  }

  .section-copy {
    min-width: 0;
  }

  h3 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  p {
    margin: 4px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;
  }

  .section-actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 8px;
  }

  .section-heading--compact {
    padding: 0 0 10px;

    h3 {
      font-size: 14px;
    }
  }
</style>
