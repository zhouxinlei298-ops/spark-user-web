import type { FlowActor, FlowGraph } from './types';

export interface FlowLane {
  actorId: FlowActor;
  label: string;
  description: string;
  color: string;
  borderColor: string;
  accentColor: string;
}

export interface FlowTypeScene {
  lanes: FlowLane[];
  defaultActor: FlowActor;
}

type FlowSceneInput = Pick<FlowGraph, 'flowType' | 'nodes'>;

function lane(actorId: FlowActor, label: string, description: string, color: string, borderColor: string, accentColor: string): FlowLane {
  return { actorId, label, description, color, borderColor, accentColor };
}

const actorLanes: Record<FlowActor, FlowLane> = {
  USER_AGENT: lane('USER_AGENT', '浏览器', '登录页面、错误页面与跳转', '#f7fbff', '#c7ddf2', '#2563eb'),
  AUTH_SERVER: lane('AUTH_SERVER', '授权服务', '授权任务、策略与条件评估', '#faf9ff', '#dcd5f3', '#5b4ae8'),
  EXTERNAL_PROVIDER: lane('EXTERNAL_PROVIDER', '外部身份提供方', '外部授权、身份提供方与回调', '#fffaf5', '#f0d5b2', '#c66a19'),
  OAUTH_PROVIDER: lane('OAUTH_PROVIDER', 'OAuth 提供方', '外部授权、身份提供方与回调', '#fffaf5', '#f0d5b2', '#c66a19'),
  OIDC_PROVIDER: lane('OIDC_PROVIDER', 'OIDC 提供方', 'discovery、JWKS 与身份断言校验', '#fffaf5', '#f0d5b2', '#c66a19'),
  SOCIAL_PROVIDER: lane('SOCIAL_PROVIDER', '社交身份提供方', '第三方社交授权与身份资料', '#fffaf5', '#f0d5b2', '#c66a19'),
  RESOURCE_SERVER: lane('RESOURCE_SERVER', '资源服务', '资源访问与受保护接口', '#f8fafc', '#cbd5e1', '#475569'),
  CLIENT: lane('CLIENT', '客户端', '客户端请求、凭据与令牌接收', '#f7fcf8', '#c7e5d0', '#1f8a4c'),
};

const defaultActorOrder: FlowActor[] = [
  'AUTH_SERVER',
  'USER_AGENT',
  'OAUTH_PROVIDER',
  'OIDC_PROVIDER',
  'SOCIAL_PROVIDER',
  'EXTERNAL_PROVIDER',
  'CLIENT',
  'RESOURCE_SERVER',
];

interface FlowTypePresentationMetadata {
  laneOrder: FlowActor[];
  defaultActor: FlowActor;
}

/** FlowType 只提供协议阅读顺序；节点和边始终以服务端组合图为准。 */
const flowTypePresentation: Record<string, FlowTypePresentationMetadata> = {
  BROWSER: { laneOrder: ['AUTH_SERVER', 'USER_AGENT'], defaultActor: 'AUTH_SERVER' },
  DIRECT_GRANT: { laneOrder: ['AUTH_SERVER', 'CLIENT'], defaultActor: 'AUTH_SERVER' },
  OAUTH2_CLIENT_LOGIN: { laneOrder: ['USER_AGENT', 'OAUTH_PROVIDER', 'AUTH_SERVER'], defaultActor: 'AUTH_SERVER' },
  OIDC_CLIENT_LOGIN: { laneOrder: ['OIDC_PROVIDER', 'USER_AGENT', 'AUTH_SERVER'], defaultActor: 'AUTH_SERVER' },
  SOCIAL_LOGIN: { laneOrder: ['USER_AGENT', 'SOCIAL_PROVIDER', 'AUTH_SERVER'], defaultActor: 'AUTH_SERVER' },
};

export const normalizeFlowType = (flowType: string | null | undefined): string => (flowType || '').trim().replace(/-/g, '_').toUpperCase();

const presentationFor = (flowType: string): FlowTypePresentationMetadata =>
  flowTypePresentation[normalizeFlowType(flowType)] || { laneOrder: defaultActorOrder, defaultActor: 'AUTH_SERVER' };

export function getFlowTypeScene(input: FlowSceneInput | string): FlowTypeScene {
  const presentation = presentationFor(typeof input === 'string' ? input : input.flowType);
  if (typeof input === 'string')
    return { lanes: presentation.laneOrder.map((actorId) => actorLanes[actorId]), defaultActor: presentation.defaultActor };
  const usedActors = new Set(input.nodes.map((node) => node.actorId));
  const orderedActors: FlowActor[] = [];
  input.nodes.forEach((node) => {
    if (!orderedActors.includes(node.actorId)) orderedActors.push(node.actorId);
  });
  return {
    lanes: orderedActors.filter((actorId) => usedActors.has(actorId)).map((actorId) => actorLanes[actorId]),
    defaultActor: presentation.defaultActor,
  };
}

export const actorLabel = (actor: FlowActor): string => actorLanes[actor].label;
