/**
 * 应用窗口（AppWindow）各视图的术语与示例数据。
 *
 * 术语全部取自 spark-user-web 的真实界面与语言包：
 * 登录页（LoginForm.vue）、授权确认页（AuthorizeForm.vue）、多因素验证文案（mfa.*）、
 * 认证异常文案（error-copy.ts）、菜单名（locale/zh-CN/router.ts）、
 * 列名与字段名（pageconfig/*.json 的 fieldName、SSO 会话策略、OIDC 客户端配置、协议配置、认证流程配置页）。
 * 表格行、应用名、ID、地址等是标注为「示例」的演示数据，不代表任何真实租户。
 */

export type WindowView =
  | 'signin' // 登录
  | 'mfa' // 安全验证
  | 'consent' // 确认授权
  | 'error' // 认证异常
  | 'apps' // 应用列表
  | 'client' // 应用详情：客户端与协议配置
  | 'flow' // 认证流程配置
  | 'audit' // IAM 安全审计
  | 'sso' // SSO 会话策略
  | 'org' // 用户列表
  | 'social' // 供应商目录（社交身份源）
  | 'tenants' // 租户管理
  | 'ops'; // 事件 Outbox

export type WindowLayout = 'auth' | 'console';

/** 登录页的主登录方式：账号密码（默认）或 Passkey 为主（对应 LoginForm.vue 的 passwordLoginEnabled / passkeyAsPrimary 两种形态）。 */
export type SignInMethod = 'password' | 'passkey';

export interface ViewMeta {
  layout: WindowLayout;
  /** 侧栏高亮的一级菜单 */
  nav: string;
  /** 面包屑：分组 / 页面 */
  group: string;
  page: string;
  /** 窗口作为一张「图」时的文字等价 */
  alt: string;
}

export const VIEW_META: Readonly<Record<WindowView, ViewMeta>> = {
  signin: {
    layout: 'auth',
    nav: '',
    group: '',
    page: '登录',
    alt: '统一登录页示例：正在访问报表中心，输入账号与密码，其他登录方式有 Passkey、GitHub 与 Gitee。',
  },
  mfa: {
    layout: 'auth',
    nav: '',
    group: '',
    page: '安全验证',
    alt: '安全验证页示例：输入认证器中的 6 位动态口令，挑战剩余 47 秒，剩余 2 次尝试机会。',
  },
  consent: {
    layout: 'auth',
    nav: '',
    group: '',
    page: '确认授权',
    alt: '授权确认页示例：报表中心请求 openid、profile、email 三项权限，当前已登录会话为 liu.qing。',
  },
  error: {
    layout: 'auth',
    nav: '',
    group: '',
    page: '认证异常',
    alt: '认证异常页示例：登录尝试次数过多，账号被临时限制登录，可返回应用。',
  },
  apps: {
    layout: 'console',
    nav: '应用与身份',
    group: '应用与身份',
    page: '应用列表',
    alt: '管理控制台示例：应用列表里有六个应用，报表中心一行被选中，已启用 PKCE。',
  },
  client: {
    layout: 'console',
    nav: '应用与身份',
    group: '应用与身份',
    page: '应用详情',
    alt: '应用详情示例：登录回调地址、注销回调地址、启用 PKCE、安全增强，以及资源 URI 与受众。',
  },
  flow: {
    layout: 'console',
    nav: '租户配置',
    group: '租户配置',
    page: '认证流程配置',
    alt: '认证流程配置示例：登录流程为自定义，依次经过账号密码、多因素认证、授权确认，再回调报表中心。',
  },
  audit: {
    layout: 'console',
    nav: '安全与审计',
    group: '安全与审计',
    page: 'IAM 安全审计',
    alt: 'IAM 安全审计示例：六条事件，其中一条账号锁定失败，错误码 account_locked。',
  },
  sso: {
    layout: 'console',
    nav: '租户配置',
    group: '租户配置',
    page: 'SSO 会话策略',
    alt: 'SSO 会话策略示例：SSO 已开启，最大生命周期 28800 秒，空闲超时 1800 秒。',
  },
  org: {
    layout: 'console',
    nav: '组织与权限',
    group: '组织与权限',
    page: '用户列表',
    alt: '管理控制台示例：用户列表里有六个用户，刘晴一行被选中，她的角色是报表中心管理员。',
  },
  social: {
    layout: 'console',
    nav: '应用与身份',
    group: '应用与身份',
    page: '供应商目录',
    alt: '供应商目录示例：GitHub 与 Gitee 已启用，钉钉停用，适配器都是 JustAuth。',
  },
  tenants: {
    layout: 'console',
    nav: '租户配置',
    group: '租户设置',
    page: '租户管理',
    alt: '租户管理示例：四个租户，星河集团一行被选中，它有 1,286 个用户。',
  },
  ops: {
    layout: 'console',
    nav: '运维中心',
    group: '运维中心',
    page: '事件 Outbox',
    alt: '事件 Outbox 示例：五条事件，账号锁定一条重试了 2 次、仍在发送中。',
  },
};

/** 侧栏：管理后台的一级菜单（真实菜单名）。 */
export const SIDE_NAV: Readonly<{ label: string; icon: string }[]> = [
  { label: '工作台', icon: 'grid' },
  { label: '组织与权限', icon: 'users' },
  { label: '应用与身份', icon: 'key-round' },
  { label: '安全与审计', icon: 'shield-check' },
  { label: '租户配置', icon: 'building-2' },
  { label: '运维中心', icon: 'activity' },
];

/** 认证页左侧的品牌说明（语言包 authPage.* 的原文）。 */
export const AUTH_BENEFITS: Readonly<{ title: string; desc: string }[]> = [
  { title: '集中身份治理', desc: '账号、凭证与会话统一管控' },
  { title: '多身份源编排', desc: '密码、社交与 MFA 按策略组合' },
  { title: '标准协议', desc: 'OAuth 2.0 / OIDC 授权链路' },
];

export const SAMPLE_APP = '报表中心';
export const SAMPLE_ACCOUNT = 'liu.qing';

/** 授权确认页的权限范围：openid / profile / email 是 OpenID Connect 的标准范围。 */
export const SCOPES: Readonly<{ code: string; desc: string }[]> = [
  { code: 'openid', desc: '获取用户唯一标识' },
  { code: 'profile', desc: '读取昵称与基本资料' },
  { code: 'email', desc: '读取邮箱地址' },
];

/** 社交身份源：供应商目录里的两个示例供应商。 */
export const SOCIAL_PROVIDERS: Readonly<{ name: string; icon: string }[]> = [
  { name: 'GitHub', icon: '/assets/icons/github.svg' },
  { name: 'Gitee', icon: '/assets/icons/gitee.svg' },
];

export interface AppRow {
  name: string;
  type: string;
  id: string;
  on: boolean;
}

/** 应用列表（列名取自 pageconfig/application.json：应用名称、应用类型、应用ID、状态）。 */
export const APP_ROWS: readonly AppRow[] = [
  { name: SAMPLE_APP, type: 'Web 应用', id: '9f3c…e21a', on: true },
  { name: '移动办公', type: '移动应用', id: '4b8d…77c0', on: true },
  { name: '数据网关控制台', type: 'Web 应用', id: 'c02a…9d4e', on: true },
  { name: '供应链协同', type: 'Web 应用', id: '7e51…30b6', on: true },
  { name: '设备巡检', type: '移动应用', id: 'd190…a8f3', on: false },
  { name: '合作方门户', type: 'Web 应用', id: '5c6b…12e4', on: true },
];

export interface FlowRow {
  type: string;
  key: string;
  mode: '自定义' | '继承默认';
  draft: boolean;
}

/** 认证流程配置列表（列名取自该页：Flow 类型、生效 Key、配置模式、草稿）。 */
export const FLOW_ROWS: readonly FlowRow[] = [
  { type: '登录', key: 'login', mode: '自定义', draft: true },
  { type: '注册', key: 'register', mode: '继承默认', draft: false },
  { type: '找回密码', key: 'forgot-password', mode: '继承默认', draft: false },
  { type: '多因素认证', key: 'mfa', mode: '自定义', draft: false },
];

/** 「登录」流程的节点：账号密码、多因素认证、授权确认、回调，都是产品已有的步骤。 */
export const FLOW_NODES: Readonly<{ name: string; note: string; gate?: boolean }[]> = [
  { name: '账号密码', note: '凭据' },
  { name: '多因素认证', note: '新设备时', gate: true },
  { name: '授权确认', note: '首次登录' },
  { name: '回调', note: SAMPLE_APP },
];

export interface Field {
  label: string;
  value?: string;
  /** 值的说明（占位提示） */
  hint?: string;
  /** 开关状态：true 开、false 关；缺省表示这不是开关 */
  on?: boolean;
}

/** 应用详情里的两组配置：标签取自 OIDC 客户端配置与协议配置页。 */
export const CLIENT_FIELDS: readonly Field[] = [
  { label: '登录回调地址', value: 'https://report.example.com/callback' },
  { label: '注销回调地址', value: 'https://report.example.com/logout' },
  { label: '启用 PKCE', on: true },
  { label: '客户端级自动授权', on: false },
  { label: '限制登录', on: false },
  { label: '安全增强', on: true },
];

export const RESOURCE_FIELDS: readonly Field[] = [
  { label: '资源 URI', value: 'https://api.example.com/report' },
  { label: '受众（aud）', hint: '留空时受众等于资源 URI' },
  { label: '绑定版本', value: '3' },
];

/** SSO 会话策略页的三个字段。 */
export const SSO_FIELDS: readonly Field[] = [
  { label: 'SSO 状态', on: true },
  { label: '最大生命周期（秒）', value: '28800' },
  { label: '空闲超时（秒）', value: '1800' },
];
export const SSO_RULE = '空闲超时不得大于最大生命周期';

export interface AuditRow {
  time: string;
  event: string;
  app: string;
  ok: boolean;
  code: string;
  grant: string;
  focus?: boolean;
}

/**
 * IAM 安全审计的列取自 pageconfig/iam-observability-event.json：发生时间、事件类型、应用、结果、错误码、授权类型。
 * 错误码 account_locked 取自认证异常分类码；授权类型为 OAuth 2.0 的「授权码」与「刷新令牌」。
 */
export const AUDIT_ROWS: readonly AuditRow[] = [
  { time: '10:42:17', event: '登录', app: SAMPLE_APP, ok: true, code: '', grant: '授权码' },
  { time: '10:41:55', event: '多因素认证', app: SAMPLE_APP, ok: true, code: '', grant: '授权码' },
  { time: '10:40:02', event: '授权码签发', app: SAMPLE_APP, ok: true, code: '', grant: '授权码' },
  { time: '10:36:48', event: '账号锁定', app: SAMPLE_APP, ok: false, code: 'account_locked', grant: '授权码', focus: true },
  { time: '09:57:11', event: '刷新令牌', app: '移动办公', ok: true, code: '', grant: '刷新令牌' },
  { time: '09:12:40', event: '授权码签发', app: '数据网关控制台', ok: true, code: '', grant: '授权码' },
];

/** 通用表格视图的一个单元格：字符串按普通文字显示，对象按下列样式显示。 */
export type TableCell =
  | string
  | {
      text: string;
      /** 等宽字体的标识、编码 */
      mono?: boolean;
      /** 状态点：启用、停用、失败 */
      status?: 'on' | 'off' | 'fail';
      /** 带点的标签（进行中、有草稿一类） */
      chip?: boolean;
      chipOn?: boolean;
      /** 名称前的真实标志 */
      logo?: string;
      /** 加粗的首要列 */
      name?: boolean;
    };

export interface TableView {
  columns: { label: string; /** 窄窗口里收起的次要列 */ narrow?: boolean }[];
  rows: readonly TableCell[][];
  /** 选中的行 */
  selected?: number;
  /** 选中行的说明条 */
  detail?: readonly string[];
}

const on = (text = '启用') => ({ text, status: 'on' as const });
const off = (text = '停用') => ({ text, status: 'off' as const });

/** 四个通用表格视图。列名取自各自的 pageconfig 与页面标签；行是示例数据。 */
export const TABLE_VIEWS: Readonly<Partial<Record<WindowView, TableView>>> = {
  // 列名取自 pageconfig/user.json
  org: {
    columns: [
      { label: '账号' },
      { label: '姓名' },
      { label: '组织数量', narrow: true },
      { label: '用户类型', narrow: true },
      { label: '状态' },
    ],
    rows: [
      [{ text: 'liu.qing', name: true }, '刘晴', '2', '管理用户', on()],
      [{ text: 'wang.hao', name: true }, '王昊', '1', '管理用户', on()],
      [{ text: 'chen.yi', name: true }, '陈毅', '3', '普通用户', on()],
      [{ text: 'zhao.min', name: true }, '赵敏', '1', '普通用户', off()],
      [{ text: 'zhou.yan', name: true }, '周燕', '2', '管理用户', on()],
      [{ text: 'sun.lei', name: true }, '孙磊', '1', '普通用户', on()],
    ],
    selected: 0,
    detail: ['刘晴', '角色：报表中心管理员', '组织：财务部 · 数据组'],
  },
  // 列名取自 pageconfig/social-provider.json；适配器是后端实际使用的 JustAuth
  social: {
    columns: [
      { label: '供应商编码' },
      { label: '名称' },
      { label: '适配器', narrow: true },
      { label: '来源', narrow: true },
      { label: '状态' },
    ],
    rows: [
      [{ text: 'github', mono: true }, { text: 'GitHub', name: true, logo: '/assets/icons/github.svg' }, 'JustAuth', '内置', on()],
      [{ text: 'gitee', mono: true }, { text: 'Gitee', name: true, logo: '/assets/icons/gitee.svg' }, 'JustAuth', '内置', on()],
      [{ text: 'dingtalk', mono: true }, { text: '钉钉', name: true, logo: '/assets/icons/dingtalk.png' }, 'JustAuth', '内置', off()],
    ],
    selected: 0,
    detail: ['GitHub', '租户社交配置 2 项', '标准社交绑定'],
  },
  // 列名取自 pageconfig/tenant.json 与「配置总览」页的标签（租户ID、管理员、用户数量）
  tenants: {
    columns: [{ label: '租户名称' }, { label: '租户ID' }, { label: '管理员', narrow: true }, { label: '用户数量' }, { label: '状态' }],
    rows: [
      [{ text: '星河集团', name: true }, { text: 'star-river', mono: true }, 'liu.qing', '1,286', on()],
      [{ text: '滨江数据中心', name: true }, { text: 'binjiang', mono: true }, 'wang.hao', '312', on()],
      [{ text: '合作方门户', name: true }, { text: 'partner', mono: true }, 'chen.yi', '2,045', on()],
      [{ text: '沙箱租户', name: true }, { text: 'sandbox', mono: true }, 'zhao.min', '18', off()],
    ],
    selected: 0,
    detail: ['星河集团', '初始化模板：企业标准', '认证页外观：已启用'],
  },
  // 列名取自 pageconfig/event-outbox.json
  ops: {
    columns: [
      { label: '事件类型' },
      { label: '聚合ID', narrow: true },
      { label: '重试' },
      { label: '状态' },
      { label: '发送时间', narrow: true },
    ],
    rows: [
      [{ text: '授权码签发', name: true }, { text: '9f3c…e21a', mono: true }, '0', on('已发送'), '10:42:17'],
      [{ text: '令牌刷新', name: true }, { text: '4b8d…77c0', mono: true }, '0', on('已发送'), '09:57:11'],
      [{ text: '账号锁定', name: true }, { text: 'wang.hao', mono: true }, '2', { text: '发送中', chip: true, chipOn: true }, '—'],
      [{ text: '用户停用', name: true }, { text: 'zhao.min', mono: true }, '0', on('已发送'), '09:31:02'],
      [{ text: '客户端配置变更', name: true }, { text: '7e51…30b6', mono: true }, '1', on('已发送'), '08:14:45'],
    ],
    selected: 2,
    detail: ['账号锁定', '已重试 2 次', '安全审计 Outbox'],
  },
};
