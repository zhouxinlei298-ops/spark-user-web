import { setI18nTranslate } from '@sparkzxl/ui-components';
import i18nInstance from './i18n';

const translateWithFallback = (key: string): string => {
  const i18n = i18nInstance.global;
  if (i18n.te(key)) {
    return i18n.t(key);
  }
  const fallbackLocale = (['en-US', 'zh-CN'] as const).find((locale) => i18n.te(key, locale));
  if (fallbackLocale) {
    return i18n.t(key, fallbackLocale);
  }
  return key;
};

// 设置 ui-components 全局翻译函数
setI18nTranslate(translateWithFallback);

// 导出 i18n 实例和配置
export { LOCALE_OPTIONS } from './i18n';

// 导出 translate 工具函数
export { translateWithFallback as translate };

export default i18nInstance;
