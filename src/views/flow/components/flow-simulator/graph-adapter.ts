import type { FlowActor, FlowGraph, FlowNode, X6Cells, X6EdgeCell, X6NodeCell } from './types';
import { edgeLabel } from './flow-edge-meta';
import { GATEWAY_BRANCH_MATCHED, GATEWAY_BRANCH_UNMATCHED } from './gateway-branch';

export const FLOW_LANE_TOP = 14;
export const FLOW_LANE_HEIGHT = 160;
export const FLOW_LANE_GAP = 10;

const TASK_WIDTH = 160;
const TASK_HEIGHT = 64;
const TERMINAL_WITH = 130;
const COLUMN_GAP = 100;
/** 条件网关是决策符号，列内居中放置一个窄菱形即可，避免占据与任务同宽的列。 */
const GATEWAY_WIDTH = 84;
const GATEWAY_HEIGHT = 64;
const START_X = 140;

/** 估算边标签徽章的实际像素宽度（fontSize 11 + 136% refWidth + 左右 padding）。 */
const estimateBadgeWidth = (text: string): number => {
  const width = Array.from(text).reduce((sum, char) => sum + (/[\u4e00-\u9fff·]/.test(char) ? 12 : 6.5), 0);
  return width * 1.36 + 24;
};

/** 按边的 rank 间隔计算每列实际需要的列间距，确保标签不溢出。 */
const computeColumnGaps = (graph: FlowGraph, rankByNodeId: Map<string, number>): number[] => {
  const maxRank = Math.max(0, ...Array.from(rankByNodeId.values()));
  const gaps = new Array<number>(maxRank).fill(COLUMN_GAP);
  graph.edges.forEach((edge) => {
    const sourceRank = rankByNodeId.get(edge.sourceId);
    const targetRank = rankByNodeId.get(edge.targetId);
    if (sourceRank === undefined || targetRank === undefined || targetRank <= sourceRank) return;
    const label = edgeLabel(edge);
    if (!label) return;
    const needed = Math.max(COLUMN_GAP, estimateBadgeWidth(label) + 20);
    for (let r = sourceRank; r < targetRank; r += 1) {
      gaps[r] = Math.max(gaps[r], needed);
    }
  });
  return gaps;
};

interface NodeVisualMetrics {
  width: number;
  height: number;
  shape: X6NodeCell['shape'];
  columnOffset: number;
}

const actorIdOf = (node: FlowNode): FlowActor => node.actorId;

const nodeVisualMetrics = (node: FlowNode): NodeVisualMetrics => {
  if (node.kind === 'CONDITION_GATEWAY') {
    return { width: GATEWAY_WIDTH, height: GATEWAY_HEIGHT, shape: 'polygon', columnOffset: (TASK_WIDTH - GATEWAY_WIDTH) / 2 };
  }
  if (node.kind === 'TERMINAL') {
    return { width: TERMINAL_WITH, height: TASK_HEIGHT, shape: 'circle', columnOffset: 50 };
  }
  return { width: TASK_WIDTH, height: TASK_HEIGHT, shape: 'rect', columnOffset: 0 };
};

export function normalizeFlowGraph(graph: FlowGraph): FlowGraph {
  return {
    ...graph,
    nodes: graph.nodes.map((node) => ({ ...node, actorId: actorIdOf(node) })),
  };
}

/**
 * 将真实 Flow 拓扑转换为只读画布所需的投影。
 *
 * 条件求值器不是 Task 的失败结果：满足条件时才进入原任务，不满足时沿任务真实 SUCCESS
 * 后继跳过该任务。网关与分支均为前端虚拟元素，原始节点、边和其 ID 不会被改写。
 */
export function toRenderableFlowGraph(graph: FlowGraph): FlowGraph {
  const conditionalNodes = graph.nodes.filter(
    (node) => node.kind === 'TASK' && node.requirement === 'CONDITIONAL' && Boolean(node.conditionEvaluatorId),
  );
  const groups = graph.groups || [];
  if (!conditionalNodes.length && !groups.length) return graph;

  const conditionalNodeIds = new Set(conditionalNodes.map((node) => node.id));
  const gatewayIdFor = (nodeId: string) => `condition-${nodeId}`;
  const conditionalProjected = graph.nodes.flatMap((node) => {
    if (!conditionalNodeIds.has(node.id)) return [node];
    return [
      {
        id: gatewayIdFor(node.id),
        kind: 'CONDITION_GATEWAY' as const,
        // 菱形已表达“决策”，这里只保留对应业务任务名，避免把 evaluator 技术 ID 挤进节点。
        label: node.label,
        actorId: 'AUTH_SERVER' as const,
        conditionEvaluatorId: node.conditionEvaluatorId,
        virtual: true,
      },
      node,
    ];
  });
  const edges = graph.edges.map((edge) =>
    conditionalNodeIds.has(edge.targetId) ? { ...edge, targetId: gatewayIdFor(edge.targetId) } : edge,
  );

  // 组节点只承载服务端下发的组事件（GROUP_STARTED/GROUP_COMPLETED）；成员关系由组定义表达，
  // 前端不再自行推断组内执行顺序或运行结果。
  const groupIds = new Set(conditionalProjected.map((node) => node.id));
  const groupNodes = groups
    .map((group) => `group:${group.groupKey}`)
    .filter((groupId) => !groupIds.has(groupId))
    .map((groupId) => ({
      id: groupId,
      kind: 'GROUP' as const,
      label: groupId.replace('group:', ''),
      actorId: 'AUTH_SERVER' as const,
      virtual: true,
    }));
  const nodes = groupNodes.length ? [...conditionalProjected, ...groupNodes] : conditionalProjected;

  conditionalNodes.forEach((node) => {
    const gatewayId = gatewayIdFor(node.id);
    // 虚拟边不写 label：展示文案统一由 gateway-branch 提供（MATCHED=满足、UNMATCHED=不满足），
    // 避免同一分支在两处各写一份文案后发生漂移。
    edges.push({
      id: `${gatewayId}-matched`,
      sourceId: gatewayId,
      targetId: node.id,
      outcome: GATEWAY_BRANCH_MATCHED,
      virtual: true,
    });
    graph.edges
      .filter((edge) => edge.sourceId === node.id && edge.outcome === 'SUCCESS')
      .forEach((successEdge) => {
        edges.push({
          id: `${gatewayId}-unmatched-${successEdge.id}`,
          sourceId: gatewayId,
          targetId: successEdge.targetId,
          outcome: GATEWAY_BRANCH_UNMATCHED,
          virtual: true,
        });
      });
  });

  return { ...graph, nodes, edges };
}

/**
 * 只保留有连线的虚拟节点。
 *
 * 条件网关必然带 `MATCHED/UNMATCHED` 虚拟边；组锚点原本用于承载运行期组事件
 * （GROUP_STARTED/GROUP_COMPLETED），静态图没有组事件可承载，无连线时不渲染，
 * 避免画布上出现孤立节点。
 */
export function pruneUnconnectedVirtualNodes(graph: FlowGraph): FlowGraph {
  const connectedNodeIds = new Set<string>();
  graph.edges.forEach((edge) => {
    connectedNodeIds.add(edge.sourceId);
    connectedNodeIds.add(edge.targetId);
  });
  const nodes = graph.nodes.filter((node) => !node.virtual || connectedNodeIds.has(node.id));
  return nodes.length === graph.nodes.length ? graph : { ...graph, nodes };
}

export function validateGraph(graph: FlowGraph): string[] {
  const diagnostics: string[] = [];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();

  graph.nodes.forEach((node) => {
    if (nodeIds.has(node.id)) {
      diagnostics.push(`节点 ${node.id} 重复`);
    }
    nodeIds.add(node.id);
  });

  graph.edges.forEach((edge) => {
    if (edgeIds.has(edge.id)) {
      diagnostics.push(`边 ${edge.id} 重复`);
    }
    edgeIds.add(edge.id);

    if (!nodeIds.has(edge.sourceId)) {
      diagnostics.push(`边 ${edge.id} 的来源节点 ${edge.sourceId} 不存在`);
    }
    if (!nodeIds.has(edge.targetId)) {
      diagnostics.push(`边 ${edge.id} 的目标节点 ${edge.targetId} 不存在`);
    }
  });

  return diagnostics;
}

/** 返回从入口到终端的确定性主路径，用于静态图高亮，不模拟运行时。 */
export function computeMainPath(graph: FlowGraph): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const incoming = new Set(graph.edges.map((edge) => edge.targetId));
  const current = graph.nodes.find((node) => !incoming.has(node.id)) || graph.nodes[0];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  let node = current;
  const visited = new Set<string>();
  while (node && !visited.has(node.id)) {
    visited.add(node.id);
    nodeIds.add(node.id);
    const sourceId = node.id;
    const next = graph.edges
      .filter((edge) => edge.sourceId === sourceId)
      .sort((a, b) => Number(Boolean(b.defaultEdge)) - Number(Boolean(a.defaultEdge)) || a.id.localeCompare(b.id))[0];
    if (!next) break;
    edgeIds.add(next.id);
    node = graph.nodes.find((candidate) => candidate.id === next.targetId) as FlowNode;
  }
  return { nodeIds, edgeIds };
}

export function toX6Cells(graph: FlowGraph, actorOrder?: FlowActor[], directPath = false): X6Cells {
  const diagnostics = validateGraph(graph);
  const renderedNodeIds = new Set<string>();
  const resolvedActorOrder = actorOrder?.length ? actorOrder : Array.from(new Set(graph.nodes.map(actorIdOf)));
  const actorLaneIndex = new Map(resolvedActorOrder.map((actor, index) => [actor, index]));
  const rankByNodeId = new Map<string, number>(graph.nodes.map((node) => [node.id, 0]));
  // Flow 定义通常是 DAG。使用最长路径层级，使动态增删任务后同层关系稳定、主线仍然从左向右。
  for (let pass = 0; pass < graph.nodes.length; pass += 1) {
    let changed = false;
    graph.edges.forEach((edge) => {
      const sourceRank = rankByNodeId.get(edge.sourceId);
      const targetRank = rankByNodeId.get(edge.targetId);
      if (sourceRank === undefined || targetRank === undefined) return;
      const nextRank = sourceRank + 1;
      if (nextRank > targetRank) {
        rankByNodeId.set(edge.targetId, nextRank);
        changed = true;
      }
    });
    if (!changed) break;
  }

  const nodesByRankAndLane = new Map<string, FlowNode[]>();
  // 列间距根据边的标签长度动态计算，使长标签不会被挤在窄间距里。
  const columnGaps = computeColumnGaps(graph, rankByNodeId);
  const xOffsetByRank = new Map<number, number>();
  let cumulativeX = START_X;
  const maxRank = Math.max(0, ...Array.from(rankByNodeId.values()));
  for (let r = 0; r <= maxRank; r += 1) {
    xOffsetByRank.set(r, cumulativeX);
    cumulativeX += TASK_WIDTH + (columnGaps[r] || COLUMN_GAP);
  }
  graph.nodes.forEach((node) => {
    const laneIndex = actorLaneIndex.get(actorIdOf(node)) ?? 0;
    const key = `${rankByNodeId.get(node.id) || 0}:${laneIndex}`;
    const siblings = nodesByRankAndLane.get(key) || [];
    siblings.push(node);
    nodesByRankAndLane.set(key, siblings);
  });

  const nodes = graph.nodes.reduce<X6NodeCell[]>((cells, node) => {
    if (renderedNodeIds.has(node.id)) return cells;

    const visual = nodeVisualMetrics(node);
    const rank = rankByNodeId.get(node.id) || 0;
    const laneIndex = actorLaneIndex.get(actorIdOf(node)) ?? 0;
    const siblings = nodesByRankAndLane.get(`${rank}:${laneIndex}`) || [];
    const siblingIndex = siblings.findIndex((sibling) => sibling.id === node.id);
    const siblingOffset = (siblingIndex - (siblings.length - 1) / 2) * 78;
    const laneY = FLOW_LANE_TOP + laneIndex * (FLOW_LANE_HEIGHT + FLOW_LANE_GAP);
    renderedNodeIds.add(node.id);
    cells.push({
      id: node.id,
      shape: visual.shape,
      x: (xOffsetByRank.get(rank) || START_X) + visual.columnOffset,
      y: laneY + (FLOW_LANE_HEIGHT - visual.height) / 2 + siblingOffset,
      width: visual.width,
      height: visual.height,
      data: node,
      ports: {
        groups: {
          in: { position: 'left' },
          out: { position: 'right' },
        },
        items: [
          { id: 'in', group: 'in' },
          { id: 'out', group: 'out' },
        ],
      },
    });
    return cells;
  }, []);

  const nodeById = new Map(nodes.map((node) => [node.id, node]));

  const renderedEdgeIds = new Set<string>();
  let unmatchedRouteIndex = 0;
  let resultRouteIndex = 0;

  /**
   * 同泳道的结果边（ERROR/REJECTED）在泳道内绕行，避免拉出横跨整图的长线。
   *
   * 这类边此前统一绕到所有泳道下方：同泳道的高度对齐目标本就在右侧同一行，浅绕一下即可；
   * 与源节点错位的目标用两段式折线（与只读查看器一致的走廊路由）。跨泳道，或浅轨道会压到
   * 同泳道其他节点时返回 undefined，回退到图底部轨道。
   */
  const sameLaneResultRoute = (
    source: X6NodeCell,
    target: X6NodeCell,
    sourceCenterY: number,
    targetCenterY: number,
    routeIndex: number,
  ): Array<{ x: number; y: number }> | undefined => {
    const laneIndex = actorLaneIndex.get(source.data.actorId) ?? 0;
    if (laneIndex !== (actorLaneIndex.get(target.data.actorId) ?? 0)) return undefined;
    const sourceRight = source.x + source.width;
    const targetLeft = target.x;
    if (Math.abs(sourceCenterY - targetCenterY) > 2) {
      const corridorX = Math.max(sourceRight + 22, Math.min(targetLeft - 22, (sourceRight + targetLeft) / 2));
      return [
        { x: corridorX, y: sourceCenterY },
        { x: corridorX, y: targetCenterY },
      ];
    }
    const laneBottom = FLOW_LANE_TOP + laneIndex * (FLOW_LANE_HEIGHT + FLOW_LANE_GAP) + FLOW_LANE_HEIGHT;
    // 浅轨道贴在源节点下方：既避开源节点本身，也不去抢泳道下沿（跳过分支折线所在的位置）
    const trackY = source.y + source.height + 14 + routeIndex * 12;
    if (trackY > laneBottom - 16) return undefined;
    const leftX = Math.min(sourceRight, targetLeft) + 24;
    const rightX = Math.max(sourceRight, targetLeft) - 24;
    const topY = Math.min(sourceCenterY, trackY);
    const bottomY = Math.max(sourceCenterY, trackY);
    const blocked = nodes.some(
      (node) =>
        node.id !== source.id &&
        node.id !== target.id &&
        (actorLaneIndex.get(node.data.actorId) ?? 0) === laneIndex &&
        node.x + node.width > leftX &&
        node.x < rightX &&
        node.y < bottomY &&
        node.y + node.height > topY,
    );
    if (blocked) return undefined;
    return [
      { x: sourceRight + 24, y: sourceCenterY },
      { x: sourceRight + 24, y: trackY },
      { x: targetLeft - 24, y: trackY },
      { x: targetLeft - 24, y: targetCenterY },
    ];
  };

  const edges = graph.edges.reduce<X6EdgeCell[]>((cells, edge) => {
    if (renderedEdgeIds.has(edge.id) || !renderedNodeIds.has(edge.sourceId) || !renderedNodeIds.has(edge.targetId)) {
      return cells;
    }

    const source = nodeById.get(edge.sourceId);
    const target = nodeById.get(edge.targetId);
    if (!source || !target) return cells;
    const sourceCenterY = source.y + source.height / 2;
    const targetCenterY = target.y + target.height / 2;
    const sourceRight = source.x + source.width;
    const targetLeft = target.x;
    let vertices: Array<{ x: number; y: number }> | undefined;
    if (directPath && Math.abs(sourceCenterY - targetCenterY) > 2) {
      const corridorX = Math.max(sourceRight + 22, Math.min(targetLeft - 22, (sourceRight + targetLeft) / 2));
      vertices = [
        { x: corridorX, y: sourceCenterY },
        { x: corridorX, y: targetCenterY },
      ];
    } else if (edge.outcome === GATEWAY_BRANCH_UNMATCHED) {
      const trackY = FLOW_LANE_TOP - 20 - unmatchedRouteIndex * 18;
      unmatchedRouteIndex += 1;
      vertices = [
        { x: sourceRight + 26, y: sourceCenterY },
        { x: sourceRight + 26, y: trackY },
        { x: targetLeft - 26, y: trackY },
        { x: targetLeft - 26, y: targetCenterY },
      ];
    } else if (edge.outcome === 'REJECTED' || edge.outcome === 'ERROR') {
      const globalTrackY = FLOW_LANE_TOP + actorLaneIndex.size * (FLOW_LANE_HEIGHT + FLOW_LANE_GAP) + 20 + resultRouteIndex * 18;
      const inLaneRoute = sameLaneResultRoute(source, target, sourceCenterY, targetCenterY, resultRouteIndex);
      resultRouteIndex += 1;
      vertices = inLaneRoute ?? [
        { x: sourceRight + 24, y: sourceCenterY },
        { x: sourceRight + 24, y: globalTrackY },
        { x: targetLeft - 24, y: globalTrackY },
        { x: targetLeft - 24, y: targetCenterY },
      ];
    } else if (Math.abs(sourceCenterY - targetCenterY) > 2) {
      const corridorX = Math.max(sourceRight + 22, Math.min(targetLeft - 22, (sourceRight + targetLeft) / 2));
      vertices = [
        { x: corridorX, y: sourceCenterY },
        { x: corridorX, y: targetCenterY },
      ];
    }

    renderedEdgeIds.add(edge.id);
    cells.push({
      id: edge.id,
      shape: 'edge',
      // 按 X6 的连接点规则，端口坐标同时作为最终收束点，避免再次被默认 boundary 计算修正。
      source: { cell: edge.sourceId, port: 'out', connectionPoint: 'anchor' },
      target: { cell: edge.targetId, port: 'in', connectionPoint: 'anchor' },
      vertices,
      data: edge,
    });
    return cells;
  }, []);

  return { nodes, edges, diagnostics };
}
