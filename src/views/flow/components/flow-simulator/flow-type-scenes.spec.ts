import { describe, expect, it } from 'vitest';
import { getFlowTypeScene } from './flow-type-scenes';
import type { FlowGraph } from './types';

const authServerNode = { id: 'verify', kind: 'TASK' as const, label: '身份校验', actorId: 'AUTH_SERVER' as const };

describe('flow type scenes', () => {
  it('renders auth-server and browser lanes for browser flow type', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'BROWSER',
      nodes: [authServerNode, { id: 'login-page', kind: 'BROWSER_PAGE', label: '登录页', actorId: 'USER_AGENT' }],
    };
    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['AUTH_SERVER', 'USER_AGENT']);
  });

  it('renders auth-server and client lanes for direct-grant', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'DIRECT_GRANT',
      nodes: [authServerNode, { id: 'token-req', kind: 'TASK', label: '令牌请求', actorId: 'CLIENT' }],
    };
    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['AUTH_SERVER', 'CLIENT']);
  });

  it('renders user-agent, oauth-provider and auth-server lanes for oauth2-client-login', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'OAUTH2_CLIENT_LOGIN',
      nodes: [
        { id: 'initiate', kind: 'TASK', label: '发起授权', actorId: 'USER_AGENT' },
        { id: 'authorize', kind: 'TASK', label: '授权认证', actorId: 'OAUTH_PROVIDER' },
        authServerNode,
      ],
    };
    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['USER_AGENT', 'OAUTH_PROVIDER', 'AUTH_SERVER']);
  });

  it('renders oidc-provider, user-agent and auth-server lanes for oidc-client-login', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'OIDC_CLIENT_LOGIN',
      nodes: [
        { id: 'initiate', kind: 'TASK', label: '发起授权', actorId: 'USER_AGENT' },
        { id: 'authorize', kind: 'TASK', label: '授权认证', actorId: 'OIDC_PROVIDER' },
        authServerNode,
      ],
    };
    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['USER_AGENT', 'OIDC_PROVIDER', 'AUTH_SERVER']);
  });

  it('renders user-agent, social-provider and auth-server lanes for social-login', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'SOCIAL_LOGIN',
      nodes: [
        { id: 'redirect', kind: 'TASK', label: '跳转第三方', actorId: 'USER_AGENT' },
        { id: 'authorize', kind: 'TASK', label: '授权认证', actorId: 'SOCIAL_PROVIDER' },
        { id: 'complete', kind: 'TASK', label: '完成认证', actorId: 'AUTH_SERVER' },
      ],
    };
    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['USER_AGENT', 'SOCIAL_PROVIDER', 'AUTH_SERVER']);
  });

  it('normalizes server flow type values before looking up presentation metadata', () => {
    expect(getFlowTypeScene('direct-grant').lanes.map((lane) => lane.actorId)).toEqual(['AUTH_SERVER', 'CLIENT']);
    expect(getFlowTypeScene('oauth2-client-login').lanes.map((lane) => lane.actorId)).toEqual([
      'USER_AGENT',
      'OAUTH_PROVIDER',
      'AUTH_SERVER',
    ]);
    expect(getFlowTypeScene('oidc-client-login').lanes.map((lane) => lane.actorId)).toEqual(['OIDC_PROVIDER', 'USER_AGENT', 'AUTH_SERVER']);
    expect(getFlowTypeScene('social-login').lanes.map((lane) => lane.actorId)).toEqual(['USER_AGENT', 'SOCIAL_PROVIDER', 'AUTH_SERVER']);
    expect(getFlowTypeScene(' browser ').defaultActor).toBe('AUTH_SERVER');
  });

  it('uses the canonical user-agent actor as the stable browser lane identity', () => {
    const flow: Pick<FlowGraph, 'flowType' | 'nodes'> = {
      flowType: 'BROWSER',
      nodes: [
        authServerNode,
        {
          id: 'login-page',
          kind: 'BROWSER_PAGE',
          label: '登录页',
          actorId: 'USER_AGENT',
        },
      ],
    };

    expect(getFlowTypeScene(flow).lanes.map((lane) => lane.actorId)).toEqual(['AUTH_SERVER', 'USER_AGENT']);
  });
});
