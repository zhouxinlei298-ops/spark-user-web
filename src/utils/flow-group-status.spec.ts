import { describe, expect, it } from 'vitest';
import { flowGroupViews, groupStatusStyle } from './flow-group-status';

describe('runtime flow group views', () => {
  it('returns an empty list when the server sends no group state', () => {
    expect(flowGroupViews(undefined)).toEqual([]);
    expect(flowGroupViews([])).toEqual([]);
  });

  it('maps server group state into display-only view models', () => {
    const views = flowGroupViews([
      {
        groupKey: 'secondary-verification',
        status: 'SKIPPED',
        displayStatus: 'SKIPPED_CONDITION',
        skipReason: 'condition',
        attemptCount: 0,
        definitionVersion: 1,
        definitionHash: '8eca5ea2cdb22adb08b04b6453ad38e42d9ac72451ebcc1235ade2acc33f507d',
      },
    ]);

    expect(views).toHaveLength(1);
    expect(views[0].groupKey).toBe('secondary-verification');
    expect(views[0].groupTitle).toBe('附加验证');
    expect(views[0].statusCode).toBe('SKIPPED_CONDITION');
    expect(views[0].label).toBe('条件不满足跳过');
    expect(views[0].color).toBe(groupStatusStyle('SKIPPED_CONDITION')?.color);
    expect(views[0].skipReason).toBe('condition');
    expect(views[0].attemptCount).toBe(0);
    expect(views[0].definitionVersion).toBe(1);
    expect(views[0].definitionHash).toBe('8eca5ea2cdb22adb08b04b6453ad38e42d9ac72451ebcc1235ade2acc33f507d');
  });

  it('prefers displayStatus and surfaces the currently selected member', () => {
    const views = flowGroupViews([
      {
        groupKey: 'secondary-verification',
        status: 'STARTED',
        displayStatus: 'GROUP_STARTED',
        selectedExecutionKey: 'verification',
      },
    ]);

    expect(views[0].statusCode).toBe('GROUP_STARTED');
    expect(views[0].groupTitle).toBe('附加验证');
    expect(views[0].member).toBe('verification');
    expect(views[0].memberTitle).toBe('验证步骤');
  });

  it('shows an unknown status verbatim instead of inventing semantics', () => {
    const views = flowGroupViews([{ groupKey: 'g', displayStatus: 'SOMETHING_NEW' }]);

    expect(views[0].statusCode).toBe('SOMETHING_NEW');
    expect(views[0].label).toBe('SOMETHING_NEW');
    expect(views[0].color).toBeUndefined();
  });

  it('falls back to status and drops entries without a group key', () => {
    const views = flowGroupViews([
      { groupKey: 'g1', status: 'GROUP_COMPLETED' },
      { groupKey: '   ', displayStatus: 'GROUP_STARTED' },
    ]);

    expect(views).toHaveLength(1);
    expect(views[0].groupKey).toBe('g1');
    expect(views[0].label).toBe('组完成');
  });
});
