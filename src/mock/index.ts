import Mock from 'mockjs';

import './user';
import './message-box';

import '@/views/daily-management/dashboard/workplace/mock';
/** simple */

import '@/views/personal/setting/mock';
/** simple end */

Mock.setup({
  timeout: '600-1000',
});
