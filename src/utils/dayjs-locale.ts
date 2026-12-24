import dayjs from 'dayjs';
import 'dayjs/locale/en';
import 'dayjs/locale/zh-cn';

const DAYJS_LOCALE_MAP: Record<string, string> = {
  'zh-CN': 'zh-cn',
  'en-US': 'en',
};

/** 将应用语言映射到 dayjs locale；未知语言回退英文，避免组件日期面板残留上一次语言。 */
export function resolveDayjsLocale(locale: string): string {
  return DAYJS_LOCALE_MAP[locale] ?? 'en';
}

/** 同步 dayjs 全局 locale；antdv-next 的日期面板依赖该全局状态。 */
export function syncDayjsLocale(locale: string): string {
  const dayjsLocale = resolveDayjsLocale(locale);
  dayjs.locale(dayjsLocale);
  return dayjsLocale;
}
