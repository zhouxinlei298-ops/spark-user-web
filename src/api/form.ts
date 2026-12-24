import axios from 'axios';
import type { UnitChannelModel } from '@/types/api';

export type { BaseInfoModel, ChannelInfoModel, UnitChannelModel } from '@/types/api';

export function submitChannelForm(data: UnitChannelModel) {
  return axios.post('/api/channel-form/submit', { data });
}
