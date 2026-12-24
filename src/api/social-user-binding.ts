import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';
import type { SocialUserBinding, SocialUserBindingQuery } from '@/types/api';

export type { SocialUserBinding, SocialUserBindingQuery } from '@/types/api';

export function pageSocialUserBindings(pageParam: PageParam, query: SocialUserBindingQuery = {}) {
  return httpClient.post<PageRecord<SocialUserBinding>>({
    url: '/admin/social-user-bindings/page',
    params: pageParam,
    data: query,
  });
}

export function unbindSocialUser(id: number) {
  return httpClient.delete<boolean>({ url: `/admin/social-user-bindings/${id}` });
}
