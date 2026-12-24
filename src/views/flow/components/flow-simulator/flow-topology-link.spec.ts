import { describe, expect, it } from 'vitest';
import { buildTopologyViewerUrl } from './flow-topology-link';

describe('buildTopologyViewerUrl', () => {
  it('keeps the snowflake draft id as a string so the viewer can resolve the draft', () => {
    const draftId = '2101152922049159169';

    const url = buildTopologyViewerUrl({ flowKey: 'browser-default', version: 2, flowType: 'browser' }, { draftId });

    expect(url).toBe(`/flow-management/flow-viewer?draftId=${draftId}`);
    expect(url).toContain(draftId);
    expect(url).not.toContain(String(Number(draftId)));
  });

  it('routes tenant graphs through tenantId and flowType instead of a platform version', () => {
    const url = buildTopologyViewerUrl({ flowKey: 'browser-default', version: 1, flowType: 'browser' }, { tenantId: 'master' });

    expect(url).toBe('/flow-management/flow-viewer?tenantId=master&flowType=browser');
    expect(url).not.toContain('flowKey');
  });

  it('falls back to the published version coordinates', () => {
    expect(buildTopologyViewerUrl({ flowKey: 'browser-default', version: 1, flowType: 'browser' }, null)).toBe(
      '/flow-management/flow-viewer?flowKey=browser-default&version=1&flowType=browser',
    );
  });

  it('returns an empty string when no flow is available', () => {
    expect(buildTopologyViewerUrl(null, { draftId: '1' })).toBe('');
  });
});
