<template>
  <SpAModal
    :open="open"
    :width="maximized ? 'calc(100vw - 32px)' : 1320"
    :top="maximized ? 16 : 48"
    :footer="false"
    :mask-closable="false"
    unmount-on-close
    @cancel="handleClose"
  >
    <template #title
      ><div class="flow-simulator-modal__title"
        ><span>{{ modalTitle }}</span
        ><SpATag v-if="activeFlow?.version != null" color="blue">v{{ activeFlow.version }}</SpATag
        ><SpATag v-if="activeFlow?.source" color="default">{{ modalSource }}</SpATag></div
      ></template
    >
    <div v-if="activeFlow" class="flow-simulator-modal">
      <SpAlert v-if="diagnostics.length" type="warning" :closable="false" class="flow-simulator-modal__alert"
        ><template #title>流程数据不完整。{{ diagnostics.join('；') }}</template></SpAlert
      >
      <div class="flow-simulator-modal__toolbar"
        ><SpASpace
          ><template v-if="comparisonFlow"
            ><span class="flow-simulator-modal__label">查看</span
            ><SpAButton size="small" :type="viewMode === 'current' ? 'primary' : 'default'" @click="viewMode = 'current'"
              >当前生效</SpAButton
            ><SpAButton size="small" :type="viewMode === 'baseline' ? 'primary' : 'default'" @click="viewMode = 'baseline'"
              >平台基线</SpAButton
            ></template
          ></SpASpace
        ><SpASpace
          ><SpAButton type="text" size="small" @click="openTopology">↗ 完整拓扑</SpAButton
          ><SpAButton type="text" @click="maximized = !maximized">{{ maximized ? '恢复窗口' : '最大化' }}</SpAButton></SpASpace
        ></div
      >
      <div class="flow-simulator-modal__content"
        ><FlowGraph :flow="activeFlow" :selected-node-id="selectedNodeId" @select-node="selectedNodeId = $event" /><FlowDetailPanel
          :flow="activeFlow"
          :selected-node-id="selectedNodeId"
      /></div>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import FlowDetailPanel from './FlowDetailPanel.vue';
  import FlowGraph from './FlowGraph.vue';
  import { buildTopologyViewerUrl } from './flow-topology-link';
  import { normalizeFlowGraph, validateGraph } from './graph-adapter';
  import type { FlowGraph as FlowGraphData } from './types';

  const props = defineProps<{
    open: boolean;
    flow: FlowGraphData | null;
    comparisonFlow?: FlowGraphData | null;
    title?: string;
    /**
     * 「完整拓扑」在新标签页打开时需要的定位参数。
     *
     * 草稿图/租户图无法从图载荷反推：草稿 ID 是雪花号（必须按字符串透传，`Number()` 会丢精度），
     * 租户解析图则需要 `tenantId` 才会走 resolved-graph 而不是平台已发布版本。
     */
    topologyQuery?: { draftId?: string; tenantId?: string } | null;
  }>();
  const emit = defineEmits<{ (event: 'update:open', open: boolean): void }>();
  const viewMode = ref<'current' | 'baseline'>('current');
  const selectedNodeId = ref<string>();
  const maximized = ref(false);
  const activeFlow = computed(() => {
    const raw = viewMode.value === 'baseline' && props.comparisonFlow ? props.comparisonFlow : props.flow;
    return raw ? normalizeFlowGraph(raw) : null;
  });
  const modalTitle = computed(() => props.title || `${activeFlow.value?.flowType || 'Flow'} 流程图`);
  const modalSource = computed(() => activeFlow.value?.source || '');
  const diagnostics = computed(() =>
    activeFlow.value ? Array.from(new Set([...(activeFlow.value.diagnostics || []), ...validateGraph(activeFlow.value)])) : [],
  );
  const openTopology = () => {
    if (!activeFlow.value) return;
    window.open(buildTopologyViewerUrl(activeFlow.value, props.topologyQuery), '_blank');
  };
  const handleClose = () => emit('update:open', false);
</script>

<style scoped lang="less">
  .flow-simulator-modal__title {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .flow-simulator-modal__alert {
    margin-bottom: 12px;
  }
  .flow-simulator-modal__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
    padding: 10px 12px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
    background: var(--sp-color-fill-subtle);
  }
  .flow-simulator-modal__label {
    color: var(--sp-color-text-secondary);
    font-size: 12px;
  }
  .flow-simulator-modal__content {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 296px;
    gap: 16px;
    min-height: 620px;
  }
  @media (max-width: 1100px) {
    .flow-simulator-modal__content {
      grid-template-columns: 1fr;
    }
  }
</style>
