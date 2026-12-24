import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';
import type { JustAuthSourceOption, SocialProvider, SocialProviderSaveInput, SocialProviderUpdateInput } from '@/types/api';

export type { JustAuthSourceOption, SocialProvider, SocialProviderSaveInput, SocialProviderUpdateInput } from '@/types/api';

export function pageSocialProviders(pageParam: PageParam) {
  return httpClient.post<PageRecord<SocialProvider>>({
    url: '/admin/social-provider/page',
    params: pageParam,
    data: {},
  });
}

export function listSocialProviders() {
  return httpClient.post<SocialProvider[]>({ url: '/admin/social-provider/list', data: {} });
}

export function listJustAuthSources() {
  return httpClient.get<JustAuthSourceOption[]>({ url: '/admin/social-provider/justauth-sources' });
}

export function updateSocialProvider(data: SocialProviderUpdateInput) {
  return httpClient.post<boolean>({ url: '/admin/social-provider/update', data });
}

export function saveSocialProvider(data: SocialProviderSaveInput) {
  return httpClient.post<boolean>({ url: '/admin/social-provider/save', data });
}

export function deleteSocialProvider(id: number | string) {
  return httpClient.delete<boolean>({ url: '/admin/social-provider/delete', params: { id } });
}
