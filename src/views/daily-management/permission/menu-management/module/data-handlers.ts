/**
 * 菜单管理模块 - 字段联动规则映射
 *
 * 核心功能：菜单类型变化时刷新上级菜单数据源
 */

import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  resolveDependencies as baseResolveDependencies,
  createUpdateOptionsDataSourceRule,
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
  /**
   * 菜单类型变化时：更新上级菜单选项
   *
   * 当用户选择不同的菜单类型时，需要重新加载对应类型的上级菜单树
   * 例如：选择"目录"类型时，上级菜单只显示目录类型
   */
  updateParentIdWhenTypeChange: createUpdateOptionsDataSourceRule({
    watchField: 'type',
    targetField: 'parentId',
    paramKey: 'type',
    immediate: true,
  }),

  /**
   * 菜单类型变化时：清空上级菜单选择
   *
   * 与 updateParentIdWhenTypeChange 配合使用，先清空再更新
   */
  clearParentIdWhenTypeChange: {
    watchField: 'type',
    action: 'clear',
    targetField: 'parentId',
  },
};

// ============================================
// 模块专用的配置解析函数
// ============================================
export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'MenuEditForm');
}
