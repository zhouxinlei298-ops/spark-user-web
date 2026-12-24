import { describe, expect, it } from 'vitest';
import { booleanSelectOptions, toOptionalBoolean } from './select-boolean';

describe('select boolean mapping', () => {
  it('uses 1/0 because SelectDS string mode normalizes true/false', () => {
    expect(booleanSelectOptions('启用', '停用')).toEqual([
      { label: '启用', value: '1' },
      { label: '停用', value: '0' },
    ]);
  });

  it('maps 1/0 to boolean and nullish to undefined', () => {
    expect(toOptionalBoolean('1')).toBe(true);
    expect(toOptionalBoolean('0')).toBe(false);
    expect(toOptionalBoolean(null)).toBeUndefined();
    expect(toOptionalBoolean(undefined)).toBeUndefined();
  });
});
