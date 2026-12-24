#!/usr/bin/env node
/**
 * AntDV 原生标签收口门禁：业务代码模板里不允许出现 `<a-*` / `</a-*`。
 *
 * 背景：应用侧已把全部原生标签收口到组件库的 `SpA*` 薄透传层（`<SpAButton>`、`<SpATable>`…）。
 * 直接写 `<a-*` 会带来两个问题：
 * 1. 框架前缀泄漏到业务代码，P1 换底座（antdv-next → 其它）时又要全量改一遍；
 * 2. 两类标签在 antdv-next 下**不会报错但功能失效**，靠人眼 review 抓不住：
 *    - `a-select-option` 只是兼容空壳（`@v-c/select` 的 Option 渲染 null）→ 下拉永远「暂无数据」；
 *    - `a-step` / `a-date-range-picker` 这类名字根本没注册 → 渲染成空标签，整块 UI 消失。
 *
 * 例外：`App.vue` 等框架接线文件也用 `SpA*`（`<SpAConfigProvider>`），因此没有白名单。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const extensions = new Set(['.vue']);
const failures = [];

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return extensions.has(extname(full)) ? [full] : [];
  });
}

const tagPattern = /<\/?a-[a-z0-9-]+/g;

for (const file of walk(srcRoot)) {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf('<template');
  const end = text.lastIndexOf('</template>');
  if (start === -1 || end === -1) continue;
  const template = text.slice(start, end);
  for (const match of template.matchAll(tagPattern)) {
    const line = template.slice(0, match.index ?? 0).split('\n').length;
    const offset = text.slice(0, start).split('\n').length - 1;
    failures.push(`${relative(root, file)}:${line + offset} 模板中仍在使用原生标签 ${match[0]}`);
  }
}

console.log('AntDV 原生标签收口检查：');
console.log('  - 扫描范围：src/**/*.vue 的 <template>（业务模板不得出现 <a-*，统一用 SpA* 薄透传层）');
if (failures.length) {
  failures.slice(0, 50).forEach((item) => console.log(`  ✗ ${item}`));
  console.log(`原生标签收口检查失败：${failures.length} 处`);
  process.exit(1);
}
console.log('原生标签收口检查通过。');
