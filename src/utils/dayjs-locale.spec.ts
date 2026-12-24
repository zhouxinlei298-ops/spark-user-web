import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { resolveDayjsLocale, syncDayjsLocale } from './dayjs-locale';

describe('dayjs locale sync', () => {
  it('maps app locales and falls back to English', () => {
    expect(resolveDayjsLocale('zh-CN')).toBe('zh-cn');
    expect(resolveDayjsLocale('en-US')).toBe('en');
    expect(resolveDayjsLocale('fr-FR')).toBe('en');
  });

  it('switches the global dayjs locale with the app locale', () => {
    expect(syncDayjsLocale('zh-CN')).toBe('zh-cn');
    expect(dayjs.locale()).toBe('zh-cn');

    expect(syncDayjsLocale('en-US')).toBe('en');
    expect(dayjs.locale()).toBe('en');
  });
});
