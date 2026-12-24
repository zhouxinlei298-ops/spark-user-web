/**
 * SelectDS 默认 valueType='string'，会把 true/false（含字符串）归一为 '1'/'0'。
 * 查询表单里的布尔筛选统一使用归一后的值，避免宿主再按 'true'/'false' 比较。
 */
export type SelectBooleanValue = '1' | '0';

export interface SelectBooleanOption {
  label: string;
  value: SelectBooleanValue;
}

export function booleanSelectOptions(positiveLabel: string, negativeLabel: string): SelectBooleanOption[] {
  return [
    { label: positiveLabel, value: '1' },
    { label: negativeLabel, value: '0' },
  ];
}

export function toOptionalBoolean(value?: SelectBooleanValue | null): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  return value === '1';
}
