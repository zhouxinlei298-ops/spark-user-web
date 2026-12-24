import { describe, expect, it, vi } from 'vitest';
import type { App } from 'vue';
import type { Router } from 'vue-router';
import { createSpComponentsPlugin } from '../create-sp-components-plugin';

const makeApp = () => {
  const registered: Record<string, unknown> = {};
  const app = {
    component: (name: string, component: unknown) => {
      registered[name] = component;
      return app;
    },
  } as unknown as App;
  return { app, registered };
};

const router = {} as Router;

describe('createSpComponentsPlugin', () => {
  it('先执行应用初始化，再按表注册组件库与应用自有组件', () => {
    const calls: string[] = [];
    const { app, registered } = makeApp();
    const plugin = createSpComponentsPlugin({
      spComponents: { SpTable: { name: 'SpTable' } as never },
      appComponents: { ExtendedAttributeForm: { name: 'ExtendedAttributeForm' } as never },
      setup: () => {
        calls.push('setup');
      },
    });

    plugin.install(app, { router });

    expect(calls).toEqual(['setup']);
    // 注册顺序不影响语义，只校验两边都注册上了
    expect(Object.keys(registered).sort()).toEqual(['ExtendedAttributeForm', 'SpTable']);
  });

  it('注册名冲突时组件库组件优先于应用自有组件', () => {
    const { app, registered } = makeApp();
    createSpComponentsPlugin({
      spComponents: { SpTable: { name: 'SpTable' } as never },
      appComponents: { SpTable: { name: 'AppTable' } as never },
      setup: () => undefined,
    }).install(app, { router });

    expect((registered.SpTable as { name: string }).name).toBe('SpTable');
  });

  it('注册组件库 SpA 契约组件，保证 dist 内部模板可解析', () => {
    const { app, registered } = makeApp();
    const spaSelect = { name: 'SpASelect' };
    const spaSelectOption = { name: 'SpASelectOption' };

    createSpComponentsPlugin({
      spaComponents: { SpASelect: spaSelect, SpASelectOption: spaSelectOption } as never,
      spComponents: { SpTable: { name: 'SpTable' } as never },
      setup: () => undefined,
    }).install(app, { router });

    expect(registered.SpASelect).toBe(spaSelect);
    expect(registered.SpASelectOption).toBe(spaSelectOption);
  });

  it('开发期对非 Sp* 注册名、缺失包装版、应用占用 Sp* 命名给出提示（不抛错）', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { app } = makeApp();

    createSpComponentsPlugin({
      // SpEditForm 属于包装版名单但没进表 → 会静默丢依赖，必须提示
      spComponents: { TableX: { name: 'TableX' } as never },
      appComponents: { SpCustomThing: { name: 'SpCustomThing' } as never },
      setup: vi.fn(), // 本用例只关心注册前的自检告警
    }).install(app, { router });

    const warnings = warnSpy.mock.calls.map((call) => String(call[0]));
    expect(warnings.some((line) => line.includes('TableX'))).toBe(true);
    expect(warnings.some((line) => line.includes('SpEditForm'))).toBe(true);
    expect(warnings.some((line) => line.includes('SpCustomThing'))).toBe(true);
    warnSpy.mockRestore();
  });
});
