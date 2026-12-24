/**
 * 全局注册的 Sp* 组件表。
 *
 * key 必须与组件自身的 `defineOptions name` 一致（组件库命名契约：SFC 名 = 导出名 = 全局注册名），
 * 应用侧由 `pnpm check:sp-component` 门禁保证业务代码只用 Sp* 名。
 *
 * 说明：表里多数组件也能被 unplugin-vue-components 自动导入，但显式全局注册仍必要——
 * 动态用法（`<component :is="'SpXxx'">`、字符串名）不会被 resolver 处理。
 */
import type { Component } from 'vue';
import {
  SpAceEditor,
  SpAlert,
  SpCardSelect,
  SpChart,
  SpCopyText,
  SpEmail,
  SpEmptyState,
  SpFileUpload as SpFileUploadBase,
  SpIcon,
  SpMetaCard,
  SpNumber,
  SpSelectAreaTree,
  SpSelectCreate,
  SpSelectDS,
  SpSelectTree,
  SpStatusTag,
  SpSvgIcon,
  SpTable,
  SpTreeOrg,
  createDependenciesWrapper,
} from '@sparkzxl/ui-components';
import { FILE_UPLOAD_ACTION, FILE_UPLOAD_VALUE_FORMAT, fileUploadHeaders } from '@/utils/file-upload';
import { ChunkUpload, EditForm, EditModal, QueryForm } from '../wrappers';

/**
 * 组件级注册入口：组件库组件在这里包一层「应用默认值」，页面与字段配置仍可逐项覆盖
 * （`createDependenciesWrapper` 的合并顺序是 `{...默认值, ...调用方 props}`）。
 *
 * 上传这条最典型：上传地址、请求头、值契约都属于应用级约定，放在这里配一次，
 * 页面只写业务差异（accept / limit / replace / 事件），不必每个用法重复三行。
 */
export const SpFileUpload = createDependenciesWrapper({
  component: SpFileUploadBase,
  name: 'SpFileUpload',
  dependencies: {
    // 统一走 BFF（必须带 /bff 前缀，见 utils/file-upload.ts）
    action: FILE_UPLOAD_ACTION,
    // 只带 CSRF；会话由 Cookie 承载，不叠加 Bearer
    getHeaders: fileUploadHeaders,
    // 本应用上传字段默认存 URL；需要模型 JSON 的字段用 fileValueFormat 覆盖
    valueFormat: FILE_UPLOAD_VALUE_FORMAT,
  },
  // 头像等场景通过 #trigger 自定义触发内容，必须透传插槽
  withSlots: true,
  // 页面可能通过 ref 调用这些方法（如 flush/ reset）
  exposeKeys: ['getFiles', 'getValue', 'hasPending', 'flush', 'reset'],
});

export const spComponents: Record<string, Component> = {
  // 基础与展示
  SpSvgIcon,
  SpNumber,
  SpEmail,
  SpAceEditor,
  SpChart,
  SpIcon,
  SpStatusTag,
  SpEmptyState,
  SpCardSelect,
  SpMetaCard,
  SpCopyText,
  SpAlert,
  // 数据与选择
  SpTable,
  SpSelectCreate,
  SpSelectDS,
  SpSelectTree,
  SpSelectAreaTree,
  SpTreeOrg,
  // 表单与上传（包装版覆盖组件库基础版，见 ../wrappers）
  SpQueryForm: QueryForm,
  SpEditForm: EditForm,
  SpEditModal: EditModal,
  SpChunkUpload: ChunkUpload,
  SpFileUpload,
};
