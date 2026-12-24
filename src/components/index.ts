/**
 * 全局组件注册入口（`main.ts` 里 `app.use(globalComponents, { router })`）。
 *
 * 本文件只做装配；具体内容拆到 `registry/` 与 `wrappers/`：
 * - `registry/create-sp-components-plugin.ts`：插件工厂（应用无关，可复制给其它宿主应用）
 * - `registry/sp-components.ts`：Sp* 组件表（含本地包装版覆盖组件库基础版）
 * - `registry/app-components.ts`：应用自有组件表
 * - `registry/wrapped-component-names.ts`：包装版名单（与 vite 的 resolver 白名单同源）
 * - `wrappers/index.ts`：`createDependenciesWrapper` 包装出的带依赖组件
 * - `echarts.ts`：echarts 按需模块
 */
import type { Component } from 'vue';
import { attachmentAccessKey, configureSpIcon, spaComponents as librarySpaComponents } from '@sparkzxl/ui-components';

import appSettings from '@/config/setting.config';
import { useAttachmentAccess } from '@/composables/use-attachment-access';
import { getAttachmentDownloadUrl } from '@/utils/attachment';
import { registerEchartsModules } from './echarts';
import { initializeHttpClient } from './http-client';
import { appComponents } from './registry/app-components';
import { createSpComponentsPlugin } from './registry/create-sp-components-plugin';
import { spComponents } from './registry/sp-components';

export default createSpComponentsPlugin({
  spaComponents: librarySpaComponents as unknown as Record<string, Component>,
  spComponents,
  appComponents,
  setup: (_app, { router }) => {
    _app.provide(attachmentAccessKey, { useAccess: useAttachmentAccess, getDownloadUrl: getAttachmentDownloadUrl });
    initializeHttpClient(router);
    // 所有图标（原生 AntDV + iconfont.cn）共用同一个 scriptUrl 入口。
    configureSpIcon({ iconFontSrc: appSettings.iconFontSrc });
    registerEchartsModules();
  },
});
