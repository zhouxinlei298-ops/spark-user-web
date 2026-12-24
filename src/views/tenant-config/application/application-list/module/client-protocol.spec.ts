import { describe, expect, it } from 'vitest';
import { normalizeClientProtocolForm } from './client-protocol';

describe('normalizeClientProtocolForm', () => {
  it('derives the only supported response type for authorization code', () => {
    const model = normalizeClientProtocolForm({
      grantTypes: 'client_credentials',
      grantTypeList: ['authorization_code'],
      responseTypeCode: '',
      responseTypes: '',
      responseTypeCodeList: [],
      responseTypeList: [],
    });

    expect(model.grantTypes).toBe('authorization_code');
    expect(model.responseTypeCode).toBe('code');
    expect(model.responseTypes).toBe('code');
    expect(model.responseTypeCodeList).toEqual(['code']);
    expect(model.responseTypeList).toEqual(['code']);
  });

  it('clears response types for non-authorization-code flows', () => {
    const model = normalizeClientProtocolForm({
      grantTypes: 'authorization_code',
      grantTypeList: ['client_credentials', 'refresh_token'],
      responseTypeCode: 'code',
      responseTypes: 'code',
      responseTypeCodeList: ['code'],
      responseTypeList: ['code'],
    });

    expect(model.grantTypes).toBe('client_credentials refresh_token');
    expect(model.responseTypeCode).toBe('');
    expect(model.responseTypes).toBe('');
    expect(model.responseTypeCodeList).toEqual([]);
    expect(model.responseTypeList).toEqual([]);
  });
});
