import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';
import type { SocialProviderConfig, SocialProviderConfigInput } from '@/types/api';

export type { SocialProviderConfig, SocialProviderConfigInput } from '@/types/api';

export interface ListAllSocialProviderConfigsResult {
  records: SocialProviderConfig[];
  total: number;
}

export function pageSocialProviderConfigs(pageParam: PageParam) {
  return httpClient.post<PageRecord<SocialProviderConfig>>({
    url: '/admin/social-provider-config/page',
    params: pageParam,
    data: {},
  });
}

export async function listAllSocialProviderConfigs(): Promise<ListAllSocialProviderConfigsResult> {
  const pageSize = 200;
  const firstPage = await pageSocialProviderConfigs({ current: 1, size: pageSize });
  const records = Array.isArray(firstPage?.records) ? [...firstPage.records] : [];
  const total = Number.parseInt(String(firstPage?.total ?? records.length), 10);
  const totalPages = Number.isFinite(total) ? Math.ceil(total / pageSize) : 1;

  const remainingPages = Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => index + 2);
  const pages = await Promise.all(remainingPages.map((current) => pageSocialProviderConfigs({ current, size: pageSize })));
  pages.forEach((page) => {
    const pageRecords = Array.isArray(page?.records) ? page.records : [];
    records.push(...pageRecords);
  });

  return { records, total: records.length };
}

export function saveSocialProviderConfig(data: SocialProviderConfigInput) {
  return httpClient.post<boolean>({ url: '/admin/social-provider-config/save', data });
}

export function updateSocialProviderConfig(data: SocialProviderConfigInput & { id: number }) {
  return httpClient.post<boolean>({ url: '/admin/social-provider-config/update', data });
}

export function updateSocialProviderConfigStatus(id: number, status: boolean) {
  return httpClient.post<boolean>({ url: `/admin/social-provider-config/${id}/status`, data: { status } });
}

export function deleteSocialProviderConfig(id: number) {
  return httpClient.delete<boolean>({ url: '/admin/social-provider-config/delete', params: { id } });
}

export function writeSocialProviderConfigSecret(id: number, clientSecret: string) {
  return httpClient.post<boolean>({
    url: `/admin/social-provider-config/${id}/secret`,
    data: { clientSecret },
  });
}
