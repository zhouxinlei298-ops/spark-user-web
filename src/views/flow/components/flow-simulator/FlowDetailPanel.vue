<template>
  <aside class="flow-detail-panel">
    <SpATypographyTitle :level="5">节点详情</SpATypographyTitle>
    <SpAEmpty v-if="!detailNode" description="选择一个任务节点查看详情" />
    <template v-else>
      <SpADescriptions :column="1" size="small" bordered>
        <SpADescriptionsItem label="名称">{{ detailNode.label }}</SpADescriptionsItem>
        <SpADescriptionsItem label="节点 ID">{{ detailNode.id }}</SpADescriptionsItem>
        <SpADescriptionsItem label="节点类型">{{ detailNode.kind }}</SpADescriptionsItem>
        <SpADescriptionsItem label="参与方">{{ actorLabel(detailNode.actorId) }}</SpADescriptionsItem>
        <SpADescriptionsItem v-if="detailNode.taskId" label="任务 ID">{{ detailNode.taskId }}</SpADescriptionsItem>
        <SpADescriptionsItem v-if="detailNode.requirement" label="执行要求">{{ detailNode.requirement }}</SpADescriptionsItem>
        <SpADescriptionsItem v-if="detailNode.conditionEvaluatorId" label="条件评估器">
          {{ detailNode.conditionEvaluatorId }}
        </SpADescriptionsItem>
      </SpADescriptions>
    </template>

    <template v-if="detailGroup">
      <SpADivider title-placement="left">组定义</SpADivider>
      <SpADescriptions :column="1" size="small" bordered>
        <SpADescriptionsItem label="组键">{{ detailGroup.groupKey }}</SpADescriptionsItem>
        <SpADescriptionsItem label="组类型">{{ detailGroup.type }}</SpADescriptionsItem>
        <SpADescriptionsItem label="组级要求">{{ detailGroup.requirement }}</SpADescriptionsItem>
        <SpADescriptionsItem v-if="detailGroup.conditionEvaluatorId" label="组级条件">
          {{ detailGroup.conditionEvaluatorId }}
        </SpADescriptionsItem>
        <SpADescriptionsItem label="成员顺序">{{ detailGroup.memberFlowNodeKeys.join(' → ') }}</SpADescriptionsItem>
      </SpADescriptions>
      <SpAlert
        type="info"
        :closable="false"
        style="margin-top: 8px"
        title="成员顺序即执行顺序；条件跳过与备选跳过/耗尽由服务端 GroupPlanner 判定，本面板只展示静态组定义。"
      />
    </template>

    <SpADivider title-placement="left">Flow 来源</SpADivider>
    <SpADescriptions :column="1" size="small" bordered>
      <SpADescriptionsItem label="Flow Key">{{ flow.flowKey }}</SpADescriptionsItem>
      <SpADescriptionsItem label="类型">{{ flow.flowType }}</SpADescriptionsItem>
      <SpADescriptionsItem label="来源">{{ flow.source || '-' }}</SpADescriptionsItem>
      <SpADescriptionsItem label="版本">{{ flow.version == null ? '-' : `v${flow.version}` }}</SpADescriptionsItem>
      <SpADescriptionsItem label="定义状态">{{ flow.status || '-' }}</SpADescriptionsItem>
    </SpADescriptions>
  </aside>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { actorLabel } from './flow-type-scenes';
  import type { FlowGraph, FlowNode } from './types';

  const props = defineProps<{
    flow: FlowGraph;
    selectedNodeId?: string;
  }>();

  const detailNode = computed<FlowNode | undefined>(() => props.flow.nodes.find((node) => node.id === props.selectedNodeId));

  /** 组节点详情只读取服务端下发的组定义，不在前端推导执行顺序或运行结果。 */
  const detailGroup = computed(() => {
    const nodeId = detailNode.value?.id;
    if (!nodeId || !nodeId.startsWith('group:')) return undefined;
    const groupKey = nodeId.slice('group:'.length);
    return props.flow.groups?.find((group) => group.groupKey === groupKey);
  });
</script>

<style scoped lang="less">
  .flow-detail-panel {
    min-width: 278px;
    max-width: 320px;
    padding: 0 4px 8px 0;
    overflow: auto;
  }
</style>
