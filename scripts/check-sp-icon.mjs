import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, relative, resolve } from 'node:path';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptDir, '..');
const workspaceRoot = resolve(appRoot, '..');

const scanRoots = [join(appRoot, 'src'), join(workspaceRoot, 'sparkzxl-component-library/packages/ui-components/src')];

const allowedIconImportFiles = new Set([
  'sparkzxl-component-library/packages/ui-components/src/components/SpIcon/icons.ts',
  'sparkzxl-component-library/packages/ui-components/src/components/SpIcon/index.vue',
]);

const legacyIconTags = [/<icon-[a-z0-9-]+\b/g, /<CIcon\b/g, /<AppIcon\b/g, /<IconComponent\b/g];
const directIconImport = /from\s*['"]@ant-design\/icons-vue['"]/g;

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      files.push(...(await collectFiles(fullPath)));
      continue;
    }
    if (['.vue', '.ts', '.tsx'].includes(extname(entry.name))) files.push(fullPath);
  }
  return files;
}

function normalizeForAllowedCheck(file) {
  const rel = relative(workspaceRoot, file).replaceAll('\\', '/');
  return rel;
}

const violations = [];

for (const root of scanRoots) {
  for (const file of await collectFiles(root)) {
    const rel = normalizeForAllowedCheck(file);
    const source = await readFile(file, 'utf8');

    if (directIconImport.test(source) && !allowedIconImportFiles.has(rel)) {
      violations.push(`${rel}: 直接 import @ant-design/icons-vue；请通过 SpIcon 暴露的 name 使用图标`);
    }
    directIconImport.lastIndex = 0;

    for (const pattern of legacyIconTags) {
      pattern.lastIndex = 0;
      if (pattern.test(source)) {
        violations.push(`${rel}: 仍在使用旧图标标签；请统一改为 <SpIcon />`);
        break;
      }
    }
  }
}

const iconFontConfigFiles = [
  join(appRoot, 'src/config/setting.config.ts'),
  join(workspaceRoot, 'sparkzxl-component-library/packages/ui-components/src/components/SpIcon/icons.ts'),
];
const iconFontUrls = [];
for (const file of iconFontConfigFiles) {
  const source = await readFile(file, 'utf8');
  const match = source.match(/font_946821_[a-z0-9]+\.js/);
  if (match) iconFontUrls.push(match[0]);
}
if (new Set(iconFontUrls).size > 1) {
  violations.push(`iconfont 脚本地址不一致：${iconFontUrls.join(' vs ')}`);
}

if (violations.length) {
  console.error('SpIcon 单源检查失败：');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log('SpIcon 单源检查通过：未发现绕过 SpIcon 的图标用法。');
