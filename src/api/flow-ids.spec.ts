import { describe, expect, it, vi } from 'vitest';

import { deleteDraft, getDraft, getDraftGraph, publishDraft } from './platform-flow';
import { getDraftGraph as getTenantDraftGraph, publishDraft as publishTenantDraft } from './tenant-flow';

const httpClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: httpClientMock }));

/** 真实草稿 ID：19 位雪花号，超出 JS 安全整数范围。 */
const SNOWFLAKE_ID = '2101179541874692097';

describe('Flow 草稿 ID 传输契约', () => {
  it('fixture 确实超出安全整数范围，否则这条测试失去意义', () => {
    expect(String(Number(SNOWFLAKE_ID))).not.toBe(SNOWFLAKE_ID);
  });

  it('平台草稿请求按字符串透传雪花 ID', () => {
    getDraft(SNOWFLAKE_ID);
    expect(httpClientMock.get).toHaveBeenLastCalledWith({ url: `/admin/platform/auth-flows/drafts/${SNOWFLAKE_ID}` });

    getDraftGraph(SNOWFLAKE_ID);
    expect(httpClientMock.get).toHaveBeenLastCalledWith({
      url: `/admin/platform/auth-flows/drafts/${SNOWFLAKE_ID}/graph`,
      params: { graphContract: 2 },
    });

    deleteDraft(SNOWFLAKE_ID);
    expect(httpClientMock.delete).toHaveBeenLastCalledWith({
      url: `/admin/platform/auth-flows/drafts/${SNOWFLAKE_ID}`,
    });

    publishDraft(SNOWFLAKE_ID, 3);
    expect(httpClientMock.post).toHaveBeenLastCalledWith({
      url: `/admin/platform/auth-flows/drafts/${SNOWFLAKE_ID}/publish`,
      params: { lockVersion: 3 },
    });
  });

  it('租户草稿请求按字符串透传雪花 ID', () => {
    getTenantDraftGraph(SNOWFLAKE_ID);
    expect(httpClientMock.get).toHaveBeenLastCalledWith({
      url: `/admin/tenant/auth-flows/drafts/${SNOWFLAKE_ID}/graph`,
      params: { graphContract: 2 },
    });

    publishTenantDraft(SNOWFLAKE_ID, 1);
    expect(httpClientMock.post).toHaveBeenLastCalledWith({
      url: `/admin/tenant/auth-flows/drafts/${SNOWFLAKE_ID}/publish`,
      params: { lockVersion: 1 },
    });
  });
});
