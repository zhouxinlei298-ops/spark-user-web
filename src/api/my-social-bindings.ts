import { httpClient } from '@sparkzxl/ui-components';
import type { SocialUserBinding } from '@/types/api';

export type { SocialUserBinding };

const api = {
  list: '/me/social-bindings',
  unbind: '/me/social-bindings',
};

/** 当前用户的有效社交绑定列表；服务端固定按登录态过滤并返回脱敏数据。 */
export function listMySocialBindings() {
  return httpClient.get<SocialUserBinding[]>({ url: api.list });
}

/** 当前用户解绑自己的社交身份；服务端校验归属和剩余登录方式。 */
export function unbindMySocialBinding(id: number) {
  return httpClient.delete<boolean>({ url: `${api.unbind}/${id}` });
}
