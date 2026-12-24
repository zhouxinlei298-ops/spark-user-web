import type { RouteRecordRaw } from 'vue-router';

/**
 * 统一受控 OAuth 异常页。
 *
 * <p>授权服务在落点解析失败、交互失效（出口 B）时会把浏览器重定向到这里
 * （`/auth/error?error=<分类码>&tenant=<租户>`），由本页按错误分类给出友好提示与处理措施；
 * 页面不读取交互凭据，也不触碰交互接口。</p>
 *
 * <p>刻意保持**无租户段**的顶层路由：租户未知（未登记 client、绑定未发布、交互记录已过期）时
 * 仍必须能渲染；租户只作为查询参数用于展示。租户下的认证页走 `/tenant/:tenant/auth/**`，
 * 数据来源是交互快照，与本页不同。</p>
 */
const authErrorRoute: RouteRecordRaw = {
  path: '/auth/error',
  name: 'AuthError',
  component: () => import('@/views/oauth/error/index.vue'),
  meta: {
    requiresAuth: false,
    title: '认证异常',
  },
};

export default authErrorRoute;
