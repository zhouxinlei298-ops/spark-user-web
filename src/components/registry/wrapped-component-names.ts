/**
 * 业务侧自行包装、注入应用依赖的组件库组件名（**唯一来源**）。
 *
 * 这些名字必须由 `src/components/index.ts` 的全局注册提供，不能被 unplugin-vue-components
 * 自动导入成组件库基础版——否则会静默丢掉 upload / userSelect / chunkUploadConfig 等依赖。
 * `config/vite.config.base.ts` 的 `spComponentResolver` 直接引用本常量，避免两处名单漂移。
 *
 * 本文件不 import 任何 Vue / SFC，保证能被 vite 配置文件安全引用。
 */
export const WRAPPED_SP_COMPONENTS = ['SpEditForm', 'SpQueryForm', 'SpEditModal', 'SpChunkUpload', 'SpFileUpload'] as const;

export type WrappedSpComponentName = (typeof WRAPPED_SP_COMPONENTS)[number];
