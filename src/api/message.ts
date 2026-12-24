import axios from 'axios';
import type { ChatRecord, MessageListType } from '@/types/api';

export type { ChatRecord, MessageListType, MessageRecord } from '@/types/api';

export function queryMessageList() {
  return axios.post<MessageListType>('/api/message/list');
}

interface MessageStatus {
  ids: number[];
}

export function setMessageStatus(data: MessageStatus) {
  return axios.post<MessageListType>('/api/message/read', data);
}

export function queryChatList() {
  return axios.post<ChatRecord[]>('/api/chat/list');
}
