#!/usr/bin/env node
/**
 * AntDV 语义门禁：拦「props 存在但语义与 Arco 不同」的用法。
 *
 * 背景：Arco → AntDV 迁移后，类型检查只能证明「prop 名存在」，证明不了语义一致。本轮实测踩到的三类：
 * 1. `a-radio-group` / `a-radio` / `a-checkbox` 的 `@change` 回传的是**事件对象**（`event.target.value` /
 *    `event.target.checked`），Arco 直接回传值 —— 把第一个参数当值用会把 `"[object Object]"` 写进表单
 *    （实测保存草稿的请求体里出现 `"radius":"[object Object]"`）。
 * 2. `a-date-picker` / `a-range-picker` / `a-time-picker` 不写 `value-format` 时模型里是 **Dayjs 对象**，
 *    Arco 时代是 Date；提交时 `String(dayjs)` 会把 `Sat Sep 27 2026 00:00:00 GMT+0800` 发给后端。
 * 3. `a-tag` 的 `color` 只认 AntDV 预设（blue/purple/cyan/green/magenta/pink/red/orange/yellow/volcano/
 *    geekblue/lime/gold）与状态色（success/processing/error/default/warning）；Arco 的 `gray` / `orangered` /
 *    `arcoblue` 会被当成**CSS 颜色**直接铺成背景（网页里白字深底，暗色模式不跟随）。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const sourceExtensions = new Set(['.vue', '.ts', '.tsx']);

/** AntDV Tag 合法取值 */
const tagColors = new Set([
  'blue',
  'purple',
  'cyan',
  'green',
  'magenta',
  'pink',
  'red',
  'orange',
  'yellow',
  'volcano',
  'geekblue',
  'lime',
  'gold',
  'success',
  'processing',
  'error',
  'default',
  'warning',
]);

/** Arco 调色板里存在、AntDV 不认的色名 */
const arcoOnlyColors = ['arcoblue', 'orangered', 'pinkpurple', 'gray'];

/** antdv-next Alert 的合法 type（Arco 与 AntDV 同一集合，多写的值会被当成 CSS 类名、样式静默失效） */
const alertTypes = new Set(['info', 'success', 'warning', 'error']);

/**
 * Arco 有、AntDV 没有（或改名）的 prop：类型检查不会报错，运行期静默失效（属性会落到 DOM 上但组件不读）。
 * 只列「踩过/确认过」的，值是 AntDV 的替代方案。
 */
const arcoOnlyProps = {
  'show-colon': 'colon（Form Item）',
  'show-text': 'show-info（Progress）',
  'text-inside': 'AntDV Progress 无此属性，用 type="line" + size 控制',
  'allow-search': 'show-search（Select）',
  'show-page-size': 'show-size-changer（Pagination）',
  'droplist': 'overlay / menu（Dropdown）',
  'ok-loading': 'confirm-loading（Modal）',
  'cancel-loading': 'AntDV 无对应，用 @cancel 自行控制',
  'on-before-ok': 'AntDV 无对应，用 @ok 返回 Promise',
  'on-before-cancel': 'AntDV 无对应，用 @cancel',
  'virtual-list-props': 'AntDV Table 无虚拟滚动',
  'scrollbar': 'AntDV Table 无自定义滚动条（SpTable 的 scrollbar 是组件库保留的兼容 prop）',
};

/** 事件对象语义的组件（`@change` 的第一个参数不是值） */
const eventChangeComponents = ['a-radio-group', 'a-radio-\b', 'a-checkbox-\b'];
/** 需要 value-format 的日期组件（否则 Dayjs 直接进模型）；宿主主要使用 SpA 薄透传层。 */
const dateComponents = ['a-date-picker', 'a-range-picker', 'a-time-picker', 'SpADatePicker', 'SpARangePicker', 'SpATimePicker'];

/** 已改名 / 已合并的旧 prop：无论 a-* 还是 SpA* 都不允许回流。 */
const deprecatedProps = {
  'checked-text': 'checked-children',
  'unchecked-text': 'un-checked-children',
  'body-style': 'styles.body',
  'head-style': 'styles.header',
  'tab-position': 'tab-placement',
  'destroy-on-close': 'destroy-on-hidden',
  'destroy-inactive-tab-pane': 'destroy-on-hidden',
  'dropdown-class-name': 'classes.popup.root',
  'dropdown-style': 'styles.popup.root',
  'dropdown-match-select-width': 'popup-match-select-width',
  'dropdown-render': 'popup-render',
  'orientation-margin': 'styles.content.margin',
  'time-picker-props': 'showTime',
  'direction': 'orientation',
  'label-placement': 'title-placement',
  'progress-dot': 'type / icon-render',
};

/** 只对 Modal/Drawer 成立的旧 API；其他业务组件的 visible 语义不在此拦截。 */
const openOnlyComponents = ['SpAModal', 'SpADrawer', 'a-modal', 'a-drawer'];

/** Card / Select / Picker 的 bordered 已由 variant 接管；Descriptions、Table、Tag 的 bordered 仍是原生 API。 */
const variantComponents = new Set([
  'SpACard',
  'a-card',
  'SpASelect',
  'a-select',
  'SpADatePicker',
  'a-date-picker',
  'SpARangePicker',
  'a-range-picker',
  'SpATimePicker',
  'a-time-picker',
]);

/**
 * 输入类组件的长度属性分两层：
 * - SpAInput/SpAInputPassword/SpAInputSearch/SpATextarea 是组件库的语义契约，
 *   宿主统一写 max-length / show-count，由组件库 inputContract 吸收 antdv-next 1.5.6
 *   「全小写 maxlength」这一框架差异；宿主写 maxlength 就绕过了契约层，换 UI 框架时要重改。
 * - 直接使用 a-input 等 antdv-next 原生组件时（不经过组件库），框架词是 maxlength / show-count。
 * show-word-limit 是 Arco 历史写法，两层都不再接受。
 */
const spaInputLengthComponents = new Set(['SpAInput', 'SpAInputPassword', 'SpAInputSearch', 'SpATextarea']);
const rawInputLengthComponents = new Set(['a-input', 'a-input-password', 'a-input-search', 'a-textarea', 'a-input-textarea']);
const spaInputLengthProps = {
  'maxlength': 'max-length',
  'show-word-limit': 'show-count',
};
const rawInputLengthProps = {
  'max-length': 'maxlength',
  'show-word-limit': 'show-count',
};

function resolveInputLengthRule(tagName) {
  if (spaInputLengthComponents.has(tagName)) return spaInputLengthProps;
  if (rawInputLengthComponents.has(tagName)) return rawInputLengthProps;
  return null;
}

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return walk(fullPath);
    return sourceExtensions.has(extname(fullPath)) ? [fullPath] : [];
  });
}

/**
 * 解析标签内部的一级子节点（自研小扫描器：模板里出现箭头函数等 `>` 字符，正则截断不可靠）。
 * 返回一级子节点描述；`<template #xxx>` 视为具名插槽，不参与默认插槽计数。
 */
const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link']);
function topLevelChildren(inner) {
  const out = [];
  const re = /<(\/?)([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+)/g;
  let depth = 0;
  let match;
  while ((match = re.exec(inner))) {
    const [, closing, name, attrs, selfClose, text] = match;
    if (text !== undefined) {
      if (depth === 0 && text.trim()) out.push({ kind: 'text', raw: text });
      continue;
    }
    if (closing) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    const isVoid = selfClose === '/' || VOID_TAGS.has(name.toLowerCase());
    if (depth === 0) {
      out.push({ kind: name.toLowerCase() === 'template' ? 'template' : 'element', name, raw: attrs });
    }
    if (!isVoid) depth += 1;
  }
  return out;
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const failures = [];

/**
 * 取出所有 <tag ...> 开标签（支持跨行）。
 * 注意：不能用 indexOf('>') 找标签结尾——属性值里的箭头函数 `(v) => ...` 会带 `>`，
 * 必须按引号状态扫描（本轮就被这个坑骗过一次：radio 的 @change 没被检出）。
 */
function findTagEnd(text, start) {
  let quote = '';
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === '>') return i;
  }
  return -1;
}

function collectTags(text, tagNames) {
  const tags = [];
  for (const name of tagNames) {
    // 用 (?=[\s/>]) 而不是 \b：否则 <a-radio 会匹配到 <a-radio-group / <a-radio-button
    const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
    for (const match of text.matchAll(re)) {
      const end = findTagEnd(text, match.index);
      if (end === -1) continue;
      tags.push({ name, start: match.index, end, raw: text.slice(match.index, end + 1) });
    }
  }
  return tags;
}

/** 去掉 <style> 段，避免把 CSS 里的颜色误判成组件用法 */
function stripStyleBlocks(text) {
  return text.replace(/<style[\s\S]*?<\/style>/g, (block) => block.replace(/[^\n]/g, ' '));
}

for (const file of walk(srcRoot)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const raw = readFileSync(file, 'utf8');
  const text = stripStyleBlocks(raw);

  // 1) radio / checkbox 的 @change 不能把首个参数当值
  for (const tag of collectTags(text, eventChangeComponents)) {
    for (const binding of tag.raw.matchAll(/@change="([^"]+)"/g)) {
      const handler = binding[1].trim();
      // `(event) => ...` / `$event => ...`：只用单参数且没有访问 .target 时，几乎必然是把事件当值用
      const arrow = handler.match(/^\(\s*([A-Za-z_$][\w$]*)\s*\)\s*=>|^([A-Za-z_$][\w$]*)\s*=>/);
      if (!arrow) continue;
      const param = arrow[1] || arrow[2];
      if (!param || handler.includes(`${param}.target`)) continue;
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 的 @change 收到的是事件对象，` +
          `请改用 (\$event) => handler(\$event.target.value) 这类写法（当前：${handler}）`,
      );
    }
  }

  // 2) 日期/时间组件必须声明 value-format，避免 Dayjs 进模型
  for (const tag of collectTags(text, dateComponents)) {
    if (/(:?)value-format|(:?)valueFormat/.test(tag.raw)) continue;
    failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 未声明 value-format，模型会拿到 Dayjs 对象（提交前需格式化）`);
  }

  // 3) a-tag 的颜色必须是 AntDV 预设/状态色
  for (const tag of collectTags(text, ['a-tag'])) {
    for (const color of tag.raw.matchAll(/(?<!:)color="([^"]+)"/g)) {
      const value = color[1].trim();
      if (/[{}$#]/.test(value)) continue; // 动态绑定/自定义色值交给研发判断
      if (!tagColors.has(value)) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <a-tag color="${value}"> 不是 AntDV 预设色（会被当成 CSS 颜色直接铺底）`);
      }
    }
  }
  for (const name of arcoOnlyColors) {
    const re = new RegExp(`['"]${name}['"]`, 'g');
    for (const match of text.matchAll(re)) {
      failures.push(`${rel}:${lineOf(text, match.index ?? 0)} 使用了 Arco 专有色名 '${name}'，AntDV 请用预设色（中性标签用 'default'）`);
    }
  }

  // 3.5) a-tag color="green" 读的是 AntDV 硬编码 preset palette（#52C41A seed），
  //      不走 colorSuccess token。项目约定成功态统一用 color="success"（受 design-tokens 控制）。
  {
    const greenRe = /color="green"|color='green'|color:\s*'green'|color:\s*"green"|\?\s*'green'\s*:/g;
    for (const match of text.matchAll(greenRe)) {
      failures.push(
        `${rel}:${lineOf(text, match.index ?? 0)} 使用了 color green（AntDV 硬编码 preset 色板，不受 design-tokens 控制），请改用 'success'`,
      );
    }
  }

  // 3.6) Form label 只写语义文本，冒号由 AntDV Form 的 colon 渲染；手写冒号会让来源分成两套。
  for (const tag of collectTags(text, ['a-form-item'])) {
    for (const label of tag.raw.matchAll(/\blabel="([^"]+)"/g)) {
      if (/[：:]\s*$/.test(label[1])) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <a-form-item> 的 label 不要手写冒号，AntDV 会按 colon 统一渲染`);
      }
    }
    if (/(?<![:\w-])prop(?=[\s=/>])/.test(tag.raw)) {
      failures.push(`${rel}:${lineOf(text, tag.start)} <a-form-item> 使用了 Arco/Element 的 prop，AntDV 用 name`);
    }
  }

  // 4) a-* / SpA* 组件上不能出现 Arco 或 AntDV 旧 prop / Arco 状态值（类型检查不报错，运行期静默失效）
  for (const match of text.matchAll(/<(a-[a-z0-9-]+|SpA[A-Za-z0-9]+)(?=[\s/>])/g)) {
    const end = findTagEnd(text, match.index);
    if (end === -1) continue;
    const tag = { name: match[0].slice(1), start: match.index, raw: text.slice(match.index, end + 1) };
    for (const [prop, replacement] of Object.entries(arcoOnlyProps)) {
      const re = new RegExp(`(^|\\s):?${prop}(?=[\\s=/>])`);
      if (re.test(tag.raw)) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 Arco 专有 prop ${prop}，AntDV 用 ${replacement}`);
      }
    }
    for (const status of tag.raw.matchAll(/(?<!:)status="(danger|success|warning)"/g)) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 的 status="${status[1]}" 是 Arco 取值，AntDV 用 error/warning（Input/Select 系）`,
      );
    }
    // a-progress：AntDV 的 percent 是 0-100，Arco 是 0-1；出现「/ 100」或 0.x 字面量基本就是把 0-1 语义带过来了
    if (tag.name === 'a-progress') {
      for (const percent of tag.raw.matchAll(/:percent="([^"]+)"/g)) {
        const expression = percent[1].trim();
        if (/\/\s*100\b/.test(expression) || /^0?\.\d+$/.test(expression)) {
          failures.push(
            `${rel}:${lineOf(text, tag.start)} <a-progress> 的 percent="${expression}" 疑似 Arco 的 0-1 语义；` +
              'AntDV 是 0-100，应传原始百分数（不要 /100，或改成 *100）',
          );
        }
      }
    }

    // AntDV 已迁移到语义 styles / variant / items API，SpA 薄透传层必须同样使用当前 API。
    for (const [prop, replacement] of Object.entries(deprecatedProps)) {
      const propPattern = new RegExp(`(^|\\s):?${prop}(?=[\\s=/>])`);
      if (propPattern.test(tag.raw)) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了旧 prop ${prop}，AntDV 用 ${replacement}`);
      }
    }

    // 输入长度语义契约：SpA* 用 max-length/show-count；直接裸用 a-* 才用 antdv-next 的 maxlength。
    const inputLengthRule = resolveInputLengthRule(tag.name);
    if (inputLengthRule) {
      for (const [prop, replacement] of Object.entries(inputLengthRule)) {
        const propPattern = new RegExp(`(^|\\s):?${prop}(?=[\\s=/>])`);
        if (propPattern.test(tag.raw)) {
          const scope = spaInputLengthComponents.has(tag.name) ? '组件库语义契约要求' : 'antdv-next 原生组件要求';
          failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 prop ${prop}，${scope} ${replacement}`);
        }
      }
    }

    if (openOnlyComponents.includes(tag.name) && /(^|\s):?visible(?=[\s=/>])/.test(tag.raw)) {
      failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了旧 prop visible，AntDV 用 open`);
    }

    if (variantComponents.has(tag.name) && /(^|\s):?bordered(?=[\s=/>])/.test(tag.raw)) {
      failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了旧 prop bordered，AntDV 用 variant`);
    }

    if ((tag.name === 'SpACard' || tag.name === 'a-card') && /(^|\s)(:?)size="(default|)"(?=[\s/>])/.test(tag.raw)) {
      failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 的 size="default" 已弃用，AntDV 用 size="medium"`);
    }
  }

  // Tabs / Steps 优先使用当前 items 数据模型；旧子组件结构在模板里不允许回流。
  for (const tag of collectTags(text, ['SpATabPane', 'a-tab-pane', 'SpAStep', 'a-step'])) {
    failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 请改用父组件的 :items 数据模型`);
  }

  // 6) Alert 的 type 必须是 antdv-next 的四种取值之一。
  //    SpAlert 用 useAttrs 收参、没有声明 props，写错值（danger/primary…）vue-tsc 不会报错，
  //    框架会把它当成自定义类名拼到 DOM 上，结果提示条样式静默失效（既不报错也不变色）。
  for (const tag of collectTags(text, ['SpAlert', 'a-alert'])) {
    for (const type of tag.raw.matchAll(/(?<![:\w-])type="([^"]*)"/g)) {
      const value = type[1].trim();
      if (!value || /[{}$#]/.test(value)) continue; // 空值/动态绑定交给研发判断
      if (!alertTypes.has(value)) {
        failures.push(
          `${rel}:${lineOf(text, tag.start)} <${tag.name} type="${value}"> 不是合法取值（可用：info / success / warning / error）；` +
            '写错时框架不会报错，提示条样式会静默失效',
        );
      }
    }
  }

  // 5) antdv-next 的 Tag 只渲染默认插槽的第一个子节点：
  //    源码 `filterEmpty(slots.default())[0]`，`<SpIcon /> 文案` 这种写法会把文案静默丢掉。
  //    图标必须走 `:icon` / `<template #icon>`。
  for (const tag of collectTags(text, ['SpATag', 'a-tag'])) {
    // 结束标签可能写成 `</SpATag\n  >`（格式化换行），必须按 \s*> 匹配，否则会跨到下个标签上
    const closeMatch = new RegExp(`</${tag.name}\\s*>`).exec(text.slice(tag.end + 1));
    if (!closeMatch) continue; // 自闭合标签没有子节点
    const end = tag.end + 1 + closeMatch.index;
    if (/[:\s]icon=|icon:/.test(tag.raw)) continue; // 已用 icon prop
    const children = topLevelChildren(text.slice(tag.end + 1, end)).filter((child) => child.kind !== 'template');
    const elements = children.filter((child) => child.kind === 'element');
    const texts = children.filter((child) => child.kind === 'text');
    if (children.length > 1) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 的默认插槽有 ${children.length} 个子节点（元素 ${elements.length} / 文本 ${texts.length}）；` +
          'antdv-next 的 Tag 只渲染第一个，其余会被静默丢弃。图标请放进 <template #icon> 或 :icon，文本只保留一个子节点',
      );
    }
  }

  // 7) Button 的 color 必须与 variant 同时出现：
  //    antdv-next 只有 `color && variant` 时才采用这组 props；保留 `type` 或缺少 `variant`
  //    时会按 type/默认规则回退，color 被静默忽略（主色文字按钮会渲染成默认文字色）。
  for (const tag of collectTags(text, ['SpAButton', 'a-button'])) {
    const hasColor = /(^|\s):?color(?=[\s=/>])/.test(tag.raw);
    const hasVariant = /(^|\s):?variant(?=[\s=/>])/.test(tag.raw);
    if (hasColor && !hasVariant) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 color 但缺少 variant；` +
          'AntDV 只有 color + variant 同时存在时才生效。主色文字按钮请用 color="primary" variant="text"',
      );
    }
  }
}

console.log('AntDV 语义检查：');
console.log(
  '  - a-*/SpA* 覆盖旧 API 与语义值；radio/checkbox @change 必须按事件对象取值；日期组件必须声明 value-format；a-tag 颜色必须是 AntDV 预设；form label 冒号由 colon 统一；SpATag 默认插槽只能有一个子节点；Alert type 必须是 info/success/warning/error；SpAButton 的 color 必须与 variant 同时使用；SpA 输入长度用 max-length/show-count（裸 a-input 才用 maxlength）',
);
if (failures.length) {
  console.error('\n发现与 AntDV 语义不符的用法：');
  failures.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}
console.log('AntDV 语义检查通过。');
