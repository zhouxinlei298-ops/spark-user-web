import { App } from 'vue';
import { debounceDirective, throttleDirective, lazyLoadDirective } from '@sparkzxl/ui-components';
import permission from './permission';

// 从组件库按需导入通用指令

/**
 * 应用层指令注册
 * - 通用指令从组件库按需导入
 * - 业务指令保留在应用层
 */
export default {
  install(Vue: App) {
    // 从组件库注册的通用指令
    // 组件库联调目录存在独立的 Vue 类型副本；运行时统一由应用 Vite alias 解析。
    Vue.directive('debounce', debounceDirective as any);
    Vue.directive('throttle', throttleDirective as any);
    Vue.directive('lazy-load', lazyLoadDirective as any);
    Vue.directive('lazy', lazyLoadDirective as any);

    // 业务指令（保留在应用层）
    Vue.directive('permission', permission);
  },
};
