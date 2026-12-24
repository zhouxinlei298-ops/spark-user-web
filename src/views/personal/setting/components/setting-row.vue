<template>
  <div class="setting-row" :class="{ 'setting-row--nested': nested }">
    <div v-if="icon" class="row-icon" :class="`row-icon--${icon}`">
      <slot name="icon" />
    </div>
    <div class="row-main">
      <div class="row-title">
        <span class="row-title-text">{{ title }}</span>
        <SpATag v-if="status" :color="status.color">{{ status.text }}</SpATag>
      </div>
      <div v-if="description" class="row-description">{{ description }}</div>
      <slot />
    </div>
    <div v-if="$slots.actions" class="row-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script lang="ts" setup>
  import type { PropType } from 'vue';

  /**
   * 统一设置条目：图标 + 标题 + 状态标签 + 说明 + 右侧操作。
   *
   * <p>所有登录方式与设备条目共用同一行结构，状态用标签表达，避免把「已绑定/未绑定」
   * 混进描述文字里。</p>
   */
  defineProps({
    title: { type: String, required: true },
    description: { type: String, default: '' },
    /** 图标配色，取 Arco 调色板名（blue/purple/green/orange）。 */
    icon: { type: String, default: '' },
    status: {
      type: Object as PropType<{ text: string; color?: string } | undefined>,
      default: undefined,
    },
    /** 嵌套模式用于区块内的设备列表，去掉图标位并压缩内边距。 */
    nested: { type: Boolean, default: false },
  });
</script>

<style scoped lang="less">
  .setting-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    background: var(--sp-color-surface-container);
  }

  .setting-row + .setting-row {
    margin-top: 10px;
  }

  .setting-row--nested {
    padding: 10px 14px;
    background: var(--sp-color-fill-subtle);
  }

  .row-icon {
    display: flex;
    flex: 0 0 32px;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 6px;
    font-size: 17px;
  }

  .row-icon--blue {
    color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-1));
  }

  .row-icon--purple {
    color: var(--sp-color-category-purple);
    background: var(--sp-color-category-purple-subtle);
  }

  .row-icon--green {
    color: var(--sp-success-6);
    background: var(--sp-success-1);
  }

  .row-icon--orange {
    color: var(--sp-warning-6);
    background: var(--sp-warning-1);
  }

  .row-icon--cyan {
    color: var(--sp-color-category-cyan);
    background: var(--sp-color-category-cyan-subtle);
  }

  .row-main {
    flex: 1;
    min-width: 0;
  }

  .row-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    color: var(--sp-color-text-primary);
    font-weight: 600;
    line-height: 22px;
  }

  .row-title-text {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .row-description {
    margin-top: 4px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;
    word-break: break-all;
  }

  .row-actions {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    align-self: center;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
  }

  @media (max-width: 720px) {
    .setting-row {
      flex-wrap: wrap;
    }

    .row-actions {
      width: 100%;
      justify-content: flex-start;
    }
  }
</style>
