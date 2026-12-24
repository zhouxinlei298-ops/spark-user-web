import { mergeConfig } from 'vite';
import { resolve } from 'path';
import configCompressPlugin from './plugin/compress';
import configVisualizerPlugin from './plugin/visualizer';
import baseConfig from './vite.config.base.mts';

export default mergeConfig(
  {
    mode: 'production',
    plugins: [configCompressPlugin('gzip'), configVisualizerPlugin()],
    build: {
      chunkSizeWarningLimit: 20480,
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
          // 公开认证页与管理台同 entry：第三方依赖只分两块，且保持 chunk 依赖单向。
          // 细分 vendor-vue / vendor-antd / vendor-misc 会因 vue-i18n→@intlify、antdv→dayjs、
          // vue-echarts→resize-detector 等跨块引用形成循环初始化，运行时报
          // "Cannot access ... before initialization"；因此除自包含的 echarts 外统一入 vendor。
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            // echarts 体积最大且不依赖 Vue；tslib 一并放入，保证该块不含外部 import。
            if (id.includes('/echarts/') || id.includes('/zrender/') || id.includes('/tslib/')) return 'vendor-echarts';
            return 'vendor';
          },
        },
        // 处理 @sparkzxl/ui-components 中的 worker 等资源
        onwarn(warning, warn) {
          // 忽略无法解析的 worker 资源警告（ui-components 会处理）
          if (warning.code === 'UNRESOLVED_IMPORT' && warning.message.includes('worker')) {
            return;
          }
          warn(warning);
        },
      },
    },
  },
  baseConfig,
);
