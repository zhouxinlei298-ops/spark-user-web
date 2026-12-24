/**
 * 需要注入应用依赖的组件库包装版。
 *
 * 为什么必须在应用侧包装：`EditForm` / `QueryForm` 的字段类型（upload、userSelect…）、
 * `ChunkUpload` 的分片接口地址都来自应用配置，而组件库不感知应用配置。
 *
 * 包装后的名字见 `../registry/wrapped-component-names.ts`（与 vite 的 resolver 白名单同源）。
 */
import {
  SpChunkUpload as ChunkUploadBase,
  SpEditForm as EditFormBase,
  SpEditModal as EditModalBase,
  SpQueryForm as QueryFormBase,
  createDependenciesWrapper,
} from '@sparkzxl/ui-components';

import appSettings from '@/config/setting.config';
import { resolveChunkFileAccess } from '@/utils/chunk-file-access';
import { FILE_UPLOAD_ACTION, FILE_UPLOAD_VALUE_FORMAT, fileUploadHeaders } from '@/utils/file-upload';
import OrganizationSelect from '../OrganizationSelect/index.vue';
import UserSelect from '../UserSelect/index.vue';

const chunkUploadConfig = appSettings.chunkUpload;

/** ChunkUpload 包装器（带分片上传依赖）- 用于独立使用 */
export const ChunkUpload = createDependenciesWrapper({
  component: ChunkUploadBase,
  name: 'SpChunkUpload',
  dependencies: {
    chunkUploadConfig,
    resolveFileAccess: resolveChunkFileAccess,
  },
});

/** EditForm 包装器（带全部字段类型） */
export const EditForm = createDependenciesWrapper({
  component: EditFormBase,
  name: 'SpEditForm',
  dependencies: {
    fieldAdapters: {
      upload: {
        action: FILE_UPLOAD_ACTION,
        valueFormat: FILE_UPLOAD_VALUE_FORMAT,
        getHeaders: fileUploadHeaders,
      },
      chunkUpload: {
        chunkUploadConfig,
        resolveFileAccess: resolveChunkFileAccess,
      },
    },
    components: {
      userSelect: {
        component: UserSelect,
        getProps: (field: any, base: any) => ({ ...base, placeholder: field.description }),
      },
      organizationSelect: {
        component: OrganizationSelect,
        getProps: (field: any, base: any) => ({ ...base, placeholder: field.description }),
      },
    },
  },
  withSlots: true,
});

// 添加标记，用于区分包装版和原始版
(EditForm as any).isWrapped = true;

/** QueryForm 包装器（带查询区字段类型） */
export const QueryForm = createDependenciesWrapper({
  component: QueryFormBase,
  name: 'SpQueryForm',
  dependencies: {
    components: {
      userSelect: {
        component: UserSelect,
        getProps: (field: any, base: any) => ({
          ...base,
          placeholder: field.description,
        }),
      },
      organizationSelect: {
        component: OrganizationSelect,
        getProps: (field: any, base: any) => ({
          ...base,
          placeholder: field.description,
        }),
      },
    },
  },
  withSlots: true,
});

/** EditModal 包装器（传入包装后的 EditForm，支持依赖注入） */
export const EditModal = createDependenciesWrapper({
  component: EditModalBase,
  name: 'SpEditModal',
  dependencies: {
    formComponent: EditForm, // 使用包装后的 EditForm，包含 upload、userSelect 等依赖
  },
  withSlots: true, // EditModal 需要支持插槽透传
});
