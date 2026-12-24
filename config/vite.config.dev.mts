import { mergeConfig, loadEnv } from 'vite';
import eslint from 'vite-plugin-eslint';
import baseConfig from './vite.config.base.mts';
import type { Plugin } from 'vite';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

import appSettings from '../src/config/setting.config';

// 开发环境变量（读取 .env / .env.development）；代理 target 取自 VITE_APP_BASE_URL。
// 注意：loadEnv 只读 .env* 文件，不读 shell 注入的 process.env，故联调开关需合并 process.env。
const env = { ...process.env, ...loadEnv('development', resolve(__dirname, '..')) };
const configuredDevPort = Number(env.VITE_APP_PORT);
const devPort =
  Number.isInteger(configuredDevPort) && configuredDevPort > 0 && configuredDevPort <= 65535 ? configuredDevPort : appSettings.devPort;

// 可选本地源码联调：设置 VITE_LINK_COMPONENTS 指向本地组件库仓库根目录，
// 则开发期把 @sparkzxl/ui-components 指向其源码（热更新）。
// 不设置时，正常消费 node_modules 中的发布版。
const linkRoot = env.VITE_LINK_COMPONENTS as string | undefined;
const componentsRoot = linkRoot ? resolve(linkRoot, 'packages/ui-components') : '';
const componentsSrc = componentsRoot ? resolve(componentsRoot, 'src') : '';
const componentsDist = componentsRoot ? resolve(componentsRoot, 'dist') : '';
const designTokensSrc = linkRoot ? resolve(linkRoot, 'packages/design-tokens/src') : '';
const sharedTypesSrc = linkRoot ? resolve(linkRoot, 'packages/shared-types/src') : '';

// 创建处理组件库内部 @/ 引用的插件 - 使用 transform 钩子
function resolveComponentsAliases(): Plugin {
  return {
    name: 'resolve-components-aliases',
    enforce: 'pre',
    transform(code, id) {
      // 只处理组件库源码文件
      if (!id.includes('packages/ui-components/src')) return null;

      // 替换组件库源码中的所有 @/ 为绝对路径
      // 同时也处理已经变成 / 开头的路径
      const transformed = code
        // 捕获组不包含前导斜杠：@\/ 匹配 "@/"，([^"']+) 捕获 "composables"，
        // 否则 path.resolve 第二个绝对路径参数会丢弃 base，把 @/composables 错写成 /composables
        .replace(/from\s+["']@\/([^"']+)["']/g, (match, importPath) => `from "${resolve(componentsSrc, importPath)}"`)
        .replace(
          /from\s+["']\/components\/([^"']+)["']/g,
          (match, importPath) => `from "${resolve(componentsSrc, 'components/' + importPath)}"`,
        )
        .replace(/from\s+["']\/utils\/([^"']+)["']/g, (match, importPath) => `from "${resolve(componentsSrc, 'utils/' + importPath)}"`)
        .replace(/from\s+["']\/types\/([^"']+)["']/g, (match, importPath) => `from "${resolve(componentsSrc, 'types/' + importPath)}"`);

      if (transformed !== code) {
        console.log('[resolve-components-aliases] transformed', id);
        return {
          code: transformed,
        };
      }
      return null;
    },
  };
}

// 联调模式下，部分第三方包（如 vue3-tree-org）ESM 入口仅提供 default export，
// 但组件库源码按命名导出消费。此插件仅对组件库源码文件发出的 import 做重定向到 shim，
// 不影响主应用自身及 shim 内部的 import（避免循环）。
function resolveVendorsShim(): Plugin {
  const shimMap: Record<string, string> = {
    'vue3-tree-org': resolve(__dirname, 'vue3-tree-org-shim.js'),
  };
  return {
    name: 'resolve-vendors-shim',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer) return null;
      // 仅处理组件库源码文件发起的 import
      if (!importer.includes('packages/ui-components/src')) return null;
      const target = shimMap[source];
      return target ?? null;
    },
  };
}

export default mergeConfig(baseConfig, {
  mode: 'development',
  ...(componentsSrc
    ? {
        resolve: {
          alias: [
            // 本地源码联调时，运行时也必须共用主应用的 Vue / dayjs 单例，
            // 否则响应式上下文、组件实例和日期对象会跨包隔离。
            {
              find: /^vue$/,
              replacement: resolve(__dirname, '../node_modules/vue'),
            },
            // 源码联调时，组件库和宿主共用宿主安装的 axios 模块。
            {
              find: /^axios$/,
              replacement: resolve(__dirname, '../node_modules/axios'),
            },
            {
              find: /^dayjs$/,
              replacement: resolve(__dirname, '../node_modules/dayjs'),
            },
            {
              find: /^dayjs\/(.+)$/,
              replacement: resolve(__dirname, '../node_modules/dayjs/$1'),
            },
            // CSS 文件指向构建产物（必须放在最前面）
            {
              find: /^@sparkzxl\/ui-components\/dist\/(.+)$/,
              replacement: resolve(componentsDist, '$1'),
            },
            // 组件库主入口指向源码
            {
              find: /^@sparkzxl\/ui-components$/,
              replacement: resolve(componentsSrc, 'index.ts'),
            },
            // 其他子路径指向源码
            {
              find: /^@sparkzxl\/ui-components\/(.+)$/,
              replacement: resolve(componentsSrc, '$1'),
            },
            // 联调时同仓库的 design-tokens / shared-types 也指向源码，
            // 否则组件库源码里的 `@sparkzxl/design-tokens/xxx.less` 无法解析。
            {
              find: /^@sparkzxl\/design-tokens$/,
              replacement: resolve(designTokensSrc, 'index.ts'),
            },
            {
              find: /^@sparkzxl\/design-tokens\/(.+)$/,
              replacement: resolve(designTokensSrc, '$1'),
            },
            {
              find: /^@sparkzxl\/shared-types$/,
              replacement: resolve(sharedTypesSrc, 'index.ts'),
            },
            {
              find: /^@sparkzxl\/shared-types\/(.+)$/,
              replacement: resolve(sharedTypesSrc, '$1'),
            },
            // vue3-ace-editor 会 import 'ace-builds/webpack-resolver'，
            // 该文件含 webpack 专用语法（file-loader!...），esbuild 无法解析，
            // 联调时指向空模块（功能等价：webpack-resolver 仅用于按需加载 ace 模块，
            // 组件已显式 import 了所需的 mode/theme）。
            {
              find: /^ace-builds\/webpack-resolver$/,
              replacement: resolve(__dirname, 'empty-module.js'),
            },
            // echarts/vue-echarts 存在「模块单例」问题：use() 注册的组件写到 echarts core
            // 的全局注册表。联调时组件库源码默认解析到组件库 node_modules 的另一份 echarts 实例，
            // 与主应用 use() 注册的实例隔离，导致 Renderer undefined。
            // 统一指向主应用 node_modules，保证全局唯一实例。
            {
              find: /^echarts$/,
              replacement: resolve(__dirname, '../node_modules/echarts'),
            },
            {
              find: /^echarts\/(core|charts|components|renderers)$/,
              replacement: resolve(__dirname, '../node_modules/echarts/$1'),
            },
            {
              find: /^vue-echarts$/,
              replacement: resolve(__dirname, '../node_modules/vue-echarts'),
            },
          ],
        },
      }
    : {}),
  server: {
    // 不自动拉起系统浏览器：本地联调按需手动打开 http://localhost:<port>。
    open: false,
    port: devPort,
    strictPort: true,
    host: '0.0.0.0',
    fs: {
      strict: false,
      allow: [__dirname, '..', '../..', componentsRoot],
    },
    watch: {
      // 只排除依赖与构建产物；应用自身 src/** 必须留在监听范围内，否则页面改动不会触发 HMR。
      // 注意不要只写否定规则（如 "!**/xxx/**"）：chokidar 的 ignored 一旦只有否定规则，语义会变成
      // 「除该目录外全部忽略」，应用源码改动将不再生效。
      // 联调模式（VITE_LINK_COMPONENTS）下组件库源码在项目根之外，Vite 会在这些模块被加载时
      // 通过 ensureWatchedFile 单独纳入监听，无需在这里声明。
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/target/**', '**/*.log'],
    },
    proxy: {
      '/api': {
        target: env.VITE_APP_BASE_URL,
        ws: false,
        changeOrigin: true,
        rewrite: (path) => path.replace(new RegExp(`^/api`), ''),
      },
      '/public/auth-assets': {
        target: env.VITE_APP_BASE_URL,
        ws: false,
        changeOrigin: true,
      },
    },
  },
  // 联调模式：组件库走源码，其依赖的 ace-builds 等 包含 webpack 专用语法
  // （file-loader!...），esbuild 预构建会失败，需排除；同时组件库源码中
  // import 的 ace-builds/src-noconflict/* 由浏览器按 ESM 直接加载即可。
  optimizeDeps: {
    exclude: ['@sparkzxl/ui-components', '@sparkzxl/shared-types', '@sparkzxl/design-tokens'],
  },
  plugins: [
    // 处理组件库内部的 @/ 引用 + 第三方包 shim（仅联调模式启用）
    ...(componentsSrc ? [resolveComponentsAliases(), resolveVendorsShim()] : []),
    eslint({
      cache: false,
      include: ['src/**/*.ts', 'src/**/*.tsx', 'src/**/*.vue'],
      exclude: ['node_modules'],
    }),
  ],
});
