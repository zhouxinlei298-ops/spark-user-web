/**
 * 组件注册插件工厂 —— 应用无关，可整份复制到 data-gateway-web 等宿主应用。
 *
 * 职责边界：
 * - 本文件只负责「按表注册」与「注册前的应用初始化」，不关心具体注册了哪些组件；
 * - 具体组件表见 `sp-components.ts`（组件库组件，含本地包装版覆盖）与 `app-components.ts`（应用自有组件）。
 *
 * 约定（与组件库命名契约一致）：
 * - 组件库组件必须以 `Sp*` 作为注册名，且与该 SFC 的 `defineOptions name` 一致；
 * - 被本地包装过、注入应用依赖的组件名，必须同时出现在 `wrapped-component-names.ts`，
 *   否则 unplugin-vue-components 会把它自动导入成组件库基础版（静默丢失依赖）。
 */
import type { App, Component } from 'vue';
import type { Router } from 'vue-router';
import { WRAPPED_SP_COMPONENTS } from './wrapped-component-names';

export interface SpComponentsPluginOptions {
  /** 组件库 AntDV 原生契约组件：组件库 dist 内部模板依赖这批全局名 */
  spaComponents?: Record<string, Component>;
  /** 组件库组件：注册名 → 组件（包装版在这里覆盖基础版） */
  spComponents: Record<string, Component>;
  /** 应用自有组件：注册名 → 组件 */
  appComponents?: Record<string, Component>;
  /** 注册之前的应用初始化（httpClient、图标源、图表模块等） */
  setup: (app: App, context: { router: Router }) => void;
}

/** 开发期自检：命名契约与包装版名单同源，避免「注册了但没进 resolver 白名单」这类静默问题 */
function assertRegistryContract(options: SpComponentsPluginOptions): void {
  if (!import.meta.env.DEV) return;

  const spNames = Object.keys(options.spComponents);
  const invalidSpNames = spNames.filter((name) => !/^Sp[A-Z]/.test(name));
  if (invalidSpNames.length) {
    console.warn(`[components] 组件库组件必须以 Sp* 注册（契约见组件库命名说明）：${invalidSpNames.join(', ')}`);
  }

  const missingWrapped = WRAPPED_SP_COMPONENTS.filter((name) => !spNames.includes(name));
  if (missingWrapped.length) {
    console.warn(`[components] 包装版组件未在 spComponents 中注册，依赖会丢失：${missingWrapped.join(', ')}`);
  }

  // Sp* 命名空间属于组件库（含本地包装版）：应用自有组件不应占用，否则会覆盖库组件注册
  const appSpNames = Object.keys(options.appComponents ?? {}).filter((name) => /^Sp[A-Z]/.test(name));
  if (appSpNames.length) {
    console.warn(`[components] 应用自有组件不应占用 Sp* 命名空间：${appSpNames.join(', ')}`);
  }
}

export function createSpComponentsPlugin(options: SpComponentsPluginOptions) {
  return {
    install(app: App, context: { router: Router }) {
      assertRegistryContract(options);
      options.setup(app, context);

      // 组件库/包装版优先：应用自有组件即使重名也不覆盖 Sp* 注册
      const entries: Record<string, Component | undefined> = {
        ...options.spaComponents,
        ...options.appComponents,
        ...options.spComponents,
      };
      Object.entries(entries).forEach(([name, component]) => {
        if (component) app.component(name, component);
      });
    },
  };
}
