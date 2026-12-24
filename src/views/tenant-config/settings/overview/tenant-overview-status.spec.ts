import { describe, expect, it } from 'vitest';

import {
  UNKNOWN_STATUS,
  authPageStatus,
  emailConfigStatus,
  flowSelectionStatus,
  identitySourceStatus,
  loginPolicyStatus,
  ssoPolicyStatus,
  templateStatus,
} from './tenant-overview-status';

describe('tenant settings overview card status', () => {
  it('reports SMTP and SSO as not configured until a row exists', () => {
    expect(emailConfigStatus([])).toEqual({ text: '未配置', tone: 'idle' });
    expect(ssoPolicyStatus([])).toEqual({ text: '未配置', tone: 'idle' });
    expect(emailConfigStatus([{ enabled: true }])).toEqual({ text: '已启用', tone: 'ok' });
    expect(ssoPolicyStatus([{ enabled: false }])).toEqual({ text: '已停用', tone: 'warn' });
  });

  it('counts the login methods instead of claiming the policy is enabled', () => {
    expect(loginPolicyStatus({ allowedLoginMethods: 'password, passkey' })).toEqual({
      text: '2 种登录方式',
      tone: 'ok',
    });
    expect(loginPolicyStatus({ allowedLoginMethods: '' })).toEqual({ text: '未配置', tone: 'idle' });
    expect(loginPolicyStatus(undefined)).toEqual(UNKNOWN_STATUS);
  });

  it('derives the appearance status from the publish state', () => {
    expect(authPageStatus({ status: 'PUBLISHED', publishedVersion: 3 })).toEqual({ text: '已发布', tone: 'ok' });
    expect(authPageStatus({ status: 'DRAFT', publishedVersion: 3 })).toEqual({ text: '草稿未发布', tone: 'warn' });
    expect(authPageStatus({ status: 'DRAFT', publishedVersion: null })).toEqual({ text: '未发布', tone: 'idle' });
    expect(authPageStatus({ status: 'DISABLED', publishedVersion: 3 })).toEqual({ text: '已停用', tone: 'warn' });
    expect(authPageStatus(undefined)).toEqual(UNKNOWN_STATUS);
  });

  it('reads provider and template totals from the paged response', () => {
    expect(identitySourceStatus('2')).toEqual({ text: '2 个供应商', tone: 'ok' });
    expect(identitySourceStatus(0)).toEqual({ text: '未配置', tone: 'idle' });
    expect(identitySourceStatus(undefined)).toEqual(UNKNOWN_STATUS);
    expect(templateStatus('5')).toEqual({ text: '5 个模板', tone: 'ok' });
    expect(templateStatus('0')).toEqual({ text: '未配置', tone: 'idle' });
  });

  it('distinguishes inherited flows from customized ones', () => {
    expect(flowSelectionStatus([{ selectionMode: 'INHERIT_DEFAULT' }, { selectionMode: 'INHERIT_DEFAULT' }])).toEqual({
      text: '继承平台默认',
      tone: 'ok',
    });
    expect(flowSelectionStatus([{ selectionMode: 'INHERIT_DEFAULT' }, { selectionMode: 'CUSTOM' }])).toEqual({
      text: '自定义 1 项',
      tone: 'ok',
    });
    expect(flowSelectionStatus([])).toEqual({ text: '未配置', tone: 'idle' });
  });
});
