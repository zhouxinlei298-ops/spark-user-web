/**
 * 租户设置概览卡片状态派生。
 *
 * <p>概览卡片原先把「已启用 / 2 个供应商 / 已配置」等文案写死在模板里，与各配置页的真实数据无关：
 * 租户从未配置 SMTP 或 SSO 时同样显示「已启用」。这里统一按子页面使用的同一份数据源派生状态，
 * 并保持「查不到 != 已启用」的口径：数据缺失或请求失败时返回 {@link UNKNOWN_STATUS}。</p>
 */

/** 状态色调：`ok` 绿色、`warn` 橙色、`idle` 灰色。 */
export type TenantOverviewStatusTone = 'ok' | 'warn' | 'idle';

export interface TenantOverviewStatus {
  text: string;
  tone: TenantOverviewStatusTone;
}

/** 数据缺失或请求失败时的中性状态。 */
export const UNKNOWN_STATUS: TenantOverviewStatus = { text: '—', tone: 'idle' };

/** 数据源可用但没有登记配置时的状态。 */
const NOT_CONFIGURED: TenantOverviewStatus = { text: '未配置', tone: 'idle' };

/** 按逗号拆分多值字段，忽略空白项。 */
function splitValues(value?: string): string[] {
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 归一化分页总数字段（后端以字符串返回）。 */
function countOf(total?: string | number): number | null {
  if (total == null || total === '') {
    return null;
  }
  const count = Number(total);
  return Number.isFinite(count) ? count : null;
}

/** SMTP 邮件配置：无登记行为「未配置」，有登记行按启用状态。 */
export function emailConfigStatus(configs?: Array<{ enabled?: boolean }>): TenantOverviewStatus {
  const config = configs?.[0];
  if (!config) {
    return NOT_CONFIGURED;
  }
  return config.enabled ? { text: '已启用', tone: 'ok' } : { text: '已停用', tone: 'warn' };
}

/** SSO 会话策略：无策略行时为「未配置」（子页面此时用默认值但不落库）。 */
export function ssoPolicyStatus(policies?: Array<{ enabled?: boolean }>): TenantOverviewStatus {
  const policy = policies?.[0];
  if (!policy) {
    return NOT_CONFIGURED;
  }
  return policy.enabled ? { text: '已启用', tone: 'ok' } : { text: '已停用', tone: 'warn' };
}

/** 登录与账号：按已启用的登录方式数量。 */
export function loginPolicyStatus(policy?: { allowedLoginMethods?: string }): TenantOverviewStatus {
  if (!policy) {
    return UNKNOWN_STATUS;
  }
  const methods = splitValues(policy.allowedLoginMethods);
  if (!methods.length) {
    return NOT_CONFIGURED;
  }
  return { text: `${methods.length} 种登录方式`, tone: 'ok' };
}

/**
 * 认证页外观：按发布状态判定。
 *
 * <p>`DISABLED` 表示租户认证页停用；没有发布版本表示从未发布；有发布版本但当前处于 `DRAFT`
 * 说明存在未发布草稿；其余为已发布。</p>
 */
export function authPageStatus(profile?: { status?: string; publishedVersion?: number | null }): TenantOverviewStatus {
  if (!profile) {
    return UNKNOWN_STATUS;
  }
  if (profile.status === 'DISABLED') {
    return { text: '已停用', tone: 'warn' };
  }
  if (profile.publishedVersion == null) {
    return { text: '未发布', tone: 'idle' };
  }
  if (profile.status === 'DRAFT') {
    return { text: '草稿未发布', tone: 'warn' };
  }
  return { text: '已发布', tone: 'ok' };
}

/** 社交身份源：按已登记供应商总数。 */
export function identitySourceStatus(total?: string | number): TenantOverviewStatus {
  const count = countOf(total);
  if (count === null) {
    return UNKNOWN_STATUS;
  }
  return count > 0 ? { text: `${count} 个供应商`, tone: 'ok' } : NOT_CONFIGURED;
}

/** 认证流程：全部继承平台默认时给出继承口径，存在自定义时给出条数。 */
export function flowSelectionStatus(selections?: Array<{ selectionMode?: string }>): TenantOverviewStatus {
  if (!selections || !selections.length) {
    return NOT_CONFIGURED;
  }
  const custom = selections.filter((item) => item.selectionMode === 'CUSTOM').length;
  return custom > 0 ? { text: `自定义 ${custom} 项`, tone: 'ok' } : { text: '继承平台默认', tone: 'ok' };
}

/** 扩展属性配置：按已登记主体类型模板总数。 */
export function templateStatus(total?: string | number): TenantOverviewStatus {
  const count = countOf(total);
  if (count === null) {
    return UNKNOWN_STATUS;
  }
  return count > 0 ? { text: `${count} 个模板`, tone: 'ok' } : NOT_CONFIGURED;
}
