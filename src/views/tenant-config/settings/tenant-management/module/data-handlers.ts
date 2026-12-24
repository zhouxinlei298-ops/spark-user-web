/**
 * 租户管理 - 字段联动规则映射
 *
 * 引用全局通用规则，定义模块特定的联动规则
 */
import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  resolveDependencies as baseResolveDependencies,
} from '@sparkzxl/ui-components';

export const conditions = {
  ...globalConditions,
};

export const handlers = {
  ...globalHandlers,
};

const customRules: Record<string, FieldDependency> = {
  tenantIdDisabled: {
    watchField: 'id',
    immediate: true,
    action: 'disable',
    condition: conditions.isEditMode,
  },
  tenantIdEnabled: {
    watchField: 'id',
    immediate: true,
    action: 'enable',
    condition: conditions.isCreateMode,
  },
};

export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'TenantManagementForm');
}
