import axios from 'axios';
import type { ContentDataRecord, PopularRecord } from '@/types/api';

export type { ContentDataRecord, PopularRecord } from '@/types/api';

export function queryContentData() {
  return axios.get<ContentDataRecord[]>('/api/content-data');
}

export function queryPopularList(params: { type: string }) {
  return axios.get<PopularRecord[]>('/api/popular/list', { params });
}
