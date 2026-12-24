<template>
  <div class="flow-viewer-page">
    <SpASpin v-if="loading" class="flow-viewer-page__loading" />
    <div v-else-if="flow" class="flow-viewer-page__body">
      <FlowGraph :flow="flow" :selected-node-id="selectedNodeId" direct-path @select-node="selectedNodeId = $event" />
      <div class="flow-viewer-page__controls"
        ><SpASpace
          ><SpAButton type="text" @click="goBack">← 返回</SpAButton><span class="flow-viewer-page__title">{{ pageTitle }}</span
          ><SpATag v-if="flow.flowType" color="blue">{{ flow.flowType }}</SpATag
          ><SpATag v-if="flow.version != null" color="success">v{{ flow.version }}</SpATag
          ><SpATag v-if="flow.source" color="default">{{ sourceLabel }}</SpATag></SpASpace
        ></div
      >
    </div>
    <SpAEmpty v-else class="flow-viewer-page__empty" description="未找到流程图数据" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { getVersionGraph, getDraftGraph } from '@/api/platform-flow';
  import { getResolvedGraph } from '@/api/tenant-flow';
  import FlowGraph from '../components/flow-simulator/FlowGraph.vue';
  import { normalizeFlowGraph } from '../components/flow-simulator/graph-adapter';
  import type { FlowGraph as FlowGraphData } from '../components/flow-simulator/types';

  const route = useRoute();
  const router = useRouter();
  const flow = ref<FlowGraphData | null>(null);
  const loading = ref(false);
  const selectedNodeId = ref<string>();
  const pageTitle = computed(() => `${route.query.flowType || flow.value?.flowType || 'Flow'} 完整拓扑`);
  const sourceLabel = computed(
    () =>
      ({
        PLATFORM_VERSION: '平台版本',
        PLATFORM_DRAFT: '平台草稿',
        PLATFORM_INHERITED: '继承平台',
        TENANT_CUSTOM: '租户 Flow',
        TENANT_DRAFT: '租户草稿',
      })[flow.value?.source || ''] ||
      flow.value?.source ||
      '-',
  );
  const goBack = () => (window.history.length > 1 ? router.back() : router.push({ name: 'PlatformFlow' }));
  const loadGraph = async () => {
    loading.value = true;
    const flowKey = route.query.flowKey as string;
    const version = route.query.version ? Number(route.query.version) : undefined;
    // 草稿 ID 是雪花号（19 位），必须按字符串透传：Number() 会丢精度，导致后端查不到草稿。
    const draftIdValue = route.query.draftId;
    const draftId = typeof draftIdValue === 'string' && draftIdValue ? draftIdValue : undefined;
    const tenantId = route.query.tenantId as string | undefined;
    const flowType = route.query.flowType as string | undefined;
    try {
      if (draftId) flow.value = normalizeFlowGraph(await getDraftGraph(draftId));
      else if (tenantId && flowType) flow.value = normalizeFlowGraph(await getResolvedGraph(tenantId, flowType));
      else if (flowKey && version) flow.value = normalizeFlowGraph(await getVersionGraph(flowKey, version));
      else flow.value = null;
    } catch {
      flow.value = null;
    } finally {
      loading.value = false;
    }
  };
  watch(() => route.query, loadGraph, { immediate: true });
</script>

<style scoped lang="less">
  .flow-viewer-page {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100vh;
    overflow: hidden;
    background: var(--sp-color-surface-page);
  }
  .flow-viewer-page__loading,
  .flow-viewer-page__empty {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
  }
  .flow-viewer-page__body {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .flow-viewer-page__body :deep(.flow-graph),
  .flow-viewer-page__body :deep(.flow-graph__canvas) {
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  .flow-viewer-page__controls {
    position: absolute;
    z-index: 3;
    top: 16px;
    left: 16px;
    max-width: calc(100% - 32px);
    padding: 8px 10px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
    background: var(--sp-color-surface-container);
    box-shadow: 0 4px 18px rgb(15 23 42 / 12%);
  }
  .flow-viewer-page__title {
    font-size: 14px;
    font-weight: 600;
  }
</style>
