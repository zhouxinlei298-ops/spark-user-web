#!/usr/bin/env node
/**
 * 敏感操作场景一致性检查（051 方案 §10）。
 *
 * 断言：spark-user-web 的 SENSITIVE_OPERATION_SCENES 键集合与
 * spark-iam-server 的 SensitiveOperationType 枚举名一一对应
 * （后端注册表是唯一事实源；前端多键/少键都判失败）。
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverCandidates = [join(webRoot, '..', 'spark-iam-server'), process.env.SPARK_IAM_SERVER_ROOT].filter(Boolean);

const serverRoot = serverCandidates.find((candidate) =>
  existsSync(join(candidate, 'authorization-server', 'src', 'main', 'java', 'com', 'github', 'sparkzxl', 'oauth')),
);

if (!serverRoot) {
  // fail-closed：找不到事实源仓库时不能静默通过，否则一致性断言形同虚设。
  console.error('敏感操作场景一致性检查：未找到 spark-iam-server 仓库（可用 SPARK_IAM_SERVER_ROOT 指定），检查失败。');
  process.exit(1);
}

const frontendFile = join(webRoot, 'src', 'api', 'sensitive-operation.ts');
const backendFile = join(
  serverRoot,
  'authorization-server',
  'src',
  'main',
  'java',
  'com',
  'github',
  'sparkzxl',
  'oauth',
  'iam',
  'authorization',
  'application',
  'sensitive',
  'SensitiveOperationType.java',
);

const frontendSource = readFileSync(frontendFile, 'utf8');
const backendSource = readFileSync(backendFile, 'utf8');

const frontendBlock = frontendSource.match(/export const SENSITIVE_OPERATION_SCENES = \{([\s\S]*?)\} as const;/);
if (!frontendBlock) {
  console.error('未能解析 SENSITIVE_OPERATION_SCENES 常量表');
  process.exit(1);
}
const frontendScenes = [...frontendBlock[1].matchAll(/^\s*([A-Z][A-Z0-9_]+):/gm)].map((m) => m[1]);

const backendScenes = [...backendSource.matchAll(/^\s{4}([A-Z][A-Z0-9_]+)\(/gm)].map((m) => m[1]);

const missingInFrontend = backendScenes.filter((scene) => !frontendScenes.includes(scene));
const unknownInFrontend = frontendScenes.filter((scene) => !backendScenes.includes(scene));

console.log('敏感操作场景一致性检查：');
console.log(`  后端注册表 ${backendScenes.length} 项，前端常量 ${frontendScenes.length} 项`);
if (missingInFrontend.length || unknownInFrontend.length) {
  if (missingInFrontend.length) {
    console.error(`  前端缺少场景：${missingInFrontend.join(', ')}`);
  }
  if (unknownInFrontend.length) {
    console.error(`  前端未登记场景（后端不存在）：${unknownInFrontend.join(', ')}`);
  }
  process.exit(1);
}
console.log('  一致性检查通过。');
