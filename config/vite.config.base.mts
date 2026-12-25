import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
import { defineConfig } from 'vite';
import svgLoader from 'vite-svg-loader';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';
import AutoImport from 'unplugin-auto-import/vite';
import { AntdvNextResolver } from '@antdv-next/auto-import-resolver';
import Components from 'unplugin-vue-components/vite';
import type { ComponentResolver } from 'unplugin-vue-components/types';
import { WRAPPED_SP_COMPONENTS } from '../src/components/registry/wrapped-component-names';

// AntdvNextResolver 1.2.0 用普通对象查表，constructor/toString 等标识符会命中
// Object.prototype 并返回原生函数。其官方 exclude 在查表前执行，这里直接排除这些原型名。
const antdvNextProtectedNames = [...Object.getOwnPropertyNames(Object.prototype), '__proto__'] as const;

const antdvNextResolver = () => AntdvNextResolver({ exclude: antdvNextProtectedNames });

// link 模式下组件入口别名必须在 merge 前生效，避免 node_modules 的发布包别名抢先解析。
const linkComponentsRoot = process.env.VITE_LINK_COMPONENTS
  ? resolve(__dirname, process.env.VITE_LINK_COMPONENTS, 'packages/ui-components')
  : '';

// 本地 link 的组件库 dist 仍会从自身目录解析 peer dependencies。这里强制所有框架运行时
// 使用宿主应用单例，避免出现两份 Vue：否则 dist 里的 watch/onMounted/resolveComponent
// 找不到应用渲染上下文，SelectDS 等组件会表现为不发起请求、SpA* 组件解析失败。
const appModule = (modulePath: string) => resolve(__dirname, '../node_modules', modulePath);
const appRuntimeAliases = [
  {
    find: /^vue$/,
    replacement: `${appModule('vue')}/dist/vue.esm-bundler.js`,
  },
  {
    find: /^vue\//,
    replacement: `${appModule('vue')}/`,
  },
  {
    find: /^dayjs$/,
    replacement: appModule('dayjs'),
  },
  {
    find: /^dayjs\//,
    replacement: `${appModule('dayjs')}/`,
  },
  {
    find: /^antdv-next$/,
    replacement: appModule('antdv-next'),
  },
  {
    find: /^antdv-next\//,
    replacement: `${appModule('antdv-next')}/`,
  },
  {
    find: /^@antdv-next\/icons$/,
    replacement: appModule('@antdv-next/icons'),
  },
  {
    find: /^@antdv-next\/icons\//,
    replacement: `${appModule('@antdv-next/icons')}/`,
  },
  {
    find: /^@vueuse\/core$/,
    replacement: appModule('@vueuse/core'),
  },
  {
    find: /^@vueuse\/core\//,
    replacement: `${appModule('@vueuse/core')}/`,
  },
  {
    find: /^vue-echarts$/,
    replacement: appModule('vue-echarts'),
  },
  {
    find: /^vue3-ace-editor$/,
    replacement: appModule('vue3-ace-editor'),
  },
  {
    find: /^vue3-tree-org$/,
    replacement: appModule('vue3-tree-org'),
  },
  {
    find: /^echarts$/,
    replacement: appModule('echarts'),
  },
  {
    find: /^echarts\//,
    replacement: `${appModule('echarts')}/`,
  },
  {
    find: /^ace-builds$/,
    replacement: `${appModule('ace-builds')}/src-noconflict/ace`,
  },
  {
    find: /^ace-builds\//,
    replacement: `${appModule('ace-builds')}/`,
  },
];

/**
 * 业务侧自行包装过、注入应用依赖的组件库组件：必须由 `src/components/index.ts` 的全局注册提供，
 * 不能被自动导入成组件库基础版（否则会丢掉 upload / userSelect / chunkUploadConfig 等依赖）。
 *
 * 名单与注册表同源（`src/components/registry/wrapped-component-names.ts`），避免两处漂移。
 */
const appRegisteredSpComponents = new Set<string>(WRAPPED_SP_COMPONENTS);

const spComponentResolver: ComponentResolver = {
  type: 'component',
  resolve(name) {
    if (!name.startsWith('Sp') || appRegisteredSpComponents.has(name)) return undefined;
    return { name, from: '@sparkzxl/ui-components' };
  },
};

export default defineConfig({
  base: '/',
  publicDir: 'public',
  plugins: [
    vue(),
    vueJsx(),
    svgLoader({ svgoConfig: {} }),
    createSvgIconsPlugin({
      // Specify the icon folder to be cached
      iconDirs: [resolve(__dirname, '../src/assets/icons')],
      // Specify symbolId format
      symbolId: 'icon-[dir]-[name]',
    }),
    AutoImport({
      imports: ['vue', 'vue-router'],
      resolvers: [antdvNextResolver()],
      // 自定义 exclude 会覆盖插件默认值；同时保留依赖目录排除，
      // 并额外排除 pnpm link 组件库的构建产物。
      exclude: [/[\\/]node_modules[\\/]/, /[\\/]\.git[\\/]/, /[\\/]sparkzxl-component-library[\\/]packages[\\/][^\\/]+[\\/]dist[\\/]/],
      dts: 'src/types/auto-imports.d.ts',
      eslintrc: {
        // 与 .eslintrc.js 的 extends 保持同一文件；dev/build 时自动同步全局变量。
        enabled: true,
        filepath: './.eslintrc-auto-import.json',
        globalsPropValue: true, // Default `true`, (true | false | 'readonly' | 'readable' | 'writable' | 'writeable')
      },
    }),
    Components({
      dts: 'src/types/auto-components.d.ts',
      // AAlert 需要先经过 Arco -> AntDV 的 title/content/default slot 兼容层。
      resolvers: [spComponentResolver, antdvNextResolver()],
      globs: ['src/components/**/**.{vue, md}'],
    }),
  ],
  resolve: {
    alias: [
      ...(linkComponentsRoot
        ? [
            { find: /^@sparkzxl\/ui-components$/, replacement: resolve(linkComponentsRoot, 'src/index.ts') },
            { find: /^@sparkzxl\/ui-components\/(.+)$/, replacement: resolve(linkComponentsRoot, 'src/$1') },
          ]
        : []),
      ...appRuntimeAliases,
      {
        find: '@',
        replacement: resolve(__dirname, '../src'),
      },
      {
        find: 'assets',
        replacement: resolve(__dirname, '../src/assets'),
      },
      {
        find: 'vue-i18n',
        replacement: 'vue-i18n/dist/vue-i18n.cjs.js', // Resolve the i18n warning issue
      },
    ],
    extensions: ['.ts', '.js'],
  },
  define: {
    'process.env': {},
    '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': false,
  },
  optimizeDeps: {
    // spark-md5 为纯 CJS 包，依赖扫描偶发未把它纳入预构建，浏览器按 ESM 直载
    // 原始 UMD 文件时报 "does not provide an export named 'default'"，显式纳入。
    // 以下为 package.json 中的全部纯 CJS 直接依赖（无 module/exports ESM 入口），
    // 统一显式纳入预构建，避免扫描遗漏导致浏览器按 ESM 直载原始 CJS 文件而挂载失败。
    include: [
      'ace-builds',
      'dayjs',
      'lodash',
      'nprogress',
      'qs',
      'spark-md5',
      'web-storage-cache',
    ],
    exclude: ['@sparkzxl/ui-components', '@sparkzxl/shared-types', '@sparkzxl/design-tokens'],
  },
  css: {
    preprocessorOptions: {
      less: {
        modifyVars: {
          hack: `true; 
               @import (reference) "${resolve('src/assets/style/breakpoint.less')}";`,
        },
        javascriptEnabled: true,
      },
    },
  },
});
