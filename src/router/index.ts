import { message } from 'antdv-next';
import { createChunkErrorRecovery, createScrollBehavior, createTitleGuard, validateRouteRecords } from '@sparkzxl/ui-components';
import { createRouter, createWebHistory } from 'vue-router';
import 'nprogress/nprogress.css';
import appSettings from '@/config/setting.config';
import { translate } from '@/locale';
import { installRouterGuards } from './guards';
import { routes } from './routes';

validateRouteRecords(routes);

const router = createRouter({
  history: createWebHistory(appSettings.publicPath),
  routes,
  scrollBehavior: createScrollBehavior(),
});

router.afterEach(createTitleGuard(appSettings.title, { translate }));
router.onError(createChunkErrorRecovery({ notify: (text) => message.warning(text) }));

installRouterGuards(router);

export default router;
