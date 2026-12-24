import axios from 'axios';
import type { LatestActivity, UnitCertification } from '@/types/api';

export type {
  BasicInfoModel,
  CertificationRecord,
  EnterpriseCertificationModel,
  LatestActivity,
  MyProjectRecord,
  MyTeamRecord,
  UnitCertification,
} from '@/types/api';

export function queryMyProjectList() {
  return axios.post('/api/user/my-project/list');
}

export function queryMyTeamList() {
  return axios.post('/api/user/my-team/list');
}

export function queryLatestActivity() {
  return axios.post<LatestActivity[]>('/api/user/latest-activity');
}

export function saveUserInfo() {
  return axios.post('/api/user/save-info');
}

export function queryCertification() {
  return axios.post<UnitCertification>('/api/user/certification');
}
