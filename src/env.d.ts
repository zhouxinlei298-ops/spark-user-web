declare module '*.vue' {
  import { DefineComponent } from 'vue';

  const component: DefineComponent<object, object, any>;
  export default component;
}

declare module 'virtual:svg-icons-register';

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.svg?url' {
  const src: string;
  export default src;
}

interface ImportMetaEnv {
  /** 是否为开发环境 */
  readonly DEV: boolean;
  /** 产品名称 */
  VITE_APP_NAME: string;
  /** 环境 */
  NODE_ENV: string;
  /** 应用端口 */
  VITE_APP_PORT: number;
  /** API 基础路径 */
  VITE_APP_BASE_API: string;
  /** 是否开启 HTTP 请求链路控制台日志 */
  VITE_APP_HTTP_TRACE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
