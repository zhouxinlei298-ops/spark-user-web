/**
 * 工单模板字段 - 字段联动规则映射
 *
 * 引用全局通用规则，定义模块特定的联动规则
 */

import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  resolveDependencies as baseResolveDependencies,
} from '@sparkzxl/ui-components';

// ============================================
// 条件函数包含全局预定义的条件函数，用于联动规则
// 用途： 主要在 dependencyRules（联动规则） 中使用，用于判断是否触发某个字段动作
// ============================================
export const conditions = {
  ...globalConditions,
  // 自定义 conditions
};

// ============================================
// 数据处理器函数集合
// 用途： 主要在 dependencyRules（联动规则） 中使用，
// 处理表单字段的异步操作，如数据获取、数据转换、数据验证
// ============================================
export const handlers = {
  ...globalHandlers,
  // 自定义处理器
};

// ============================================
// 模块特定的联动规则
// ============================================
const customRules: Record<string, FieldDependency> = {
  // 在这里添加模块特定的联动规则
};

// ============================================
// 模块专用的配置解析函数
// ============================================
export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'WorkOrderTemplateFieldEditForm');
}
