import { useUserStore } from '@/store';
import { initiateBffLogout } from '@/api/login';
import { clearManagementAuthorizationAttempt } from '@/utils/oauth-authorization';

export default function useUser() {
  const userStore = useUserStore();
  const logout = async () => {
    try {
      const { logoutUri } = await initiateBffLogout();
      const target = new URL(logoutUri, window.location.origin);
      // 内网 K8s 部署可能通过 HTTP 暴露认证中心；logoutUri 由受管 BFF 构造，
      // 这里只做导航形状校验，不再叠加前端主机白名单或 HTTPS-only 限制。
      if (target.username || target.password || target.hash || (target.protocol !== 'https:' && target.protocol !== 'http:')) {
        throw new Error('退出地址无效');
      }
      clearManagementAuthorizationAttempt();
      window.location.assign(target.href);
    } catch {
      try {
        await userStore.logout();
      } catch {
        // Store 会清理本地资料；服务不可达时仍进入中立页，不宣称服务端退出成功。
      }
      clearManagementAuthorizationAttempt();
      window.location.assign('/signed-out');
    }
  };
  return { logout };
}
