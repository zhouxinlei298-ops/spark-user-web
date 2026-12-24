/**
 * 构建恢复码文本文件内容。
 *
 * @param codes 本次生成响应中的恢复码明文
 * @return 逐行分隔并以换行结尾的文件内容；没有恢复码时返回空字符串
 */
export function buildRecoveryCodesFileContent(codes: readonly string[]): string {
  if (!codes.length) {
    return '';
  }
  return `${codes.join('\n')}\n`;
}

/**
 * 构建恢复码下载文件名。
 *
 * @param now 恢复码本次生成的时间
 * @return 本地时间格式的 TXT 文件名
 */
export function buildRecoveryCodesFileName(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('');
  const time = [pad(now.getHours()), pad(now.getMinutes()), pad(now.getSeconds())].join('');
  return `recovery-codes-${stamp}-${time}.txt`;
}

/**
 * 将本次响应中已展示的恢复码保存为本地文本文件。
 *
 * <p>文件内容完全来自前端内存中的本次生成结果，不请求服务端，也不会生成新的明文。</p>
 *
 * @param codes 本次生成响应中的恢复码明文
 * @param now 文件名时间戳基准
 * @return 是否发起了浏览器下载；浏览器能力缺失或无恢复码时返回 false
 */
export function downloadRecoveryCodesFile(codes: readonly string[], now: Date = new Date()): boolean {
  const content = buildRecoveryCodesFileContent(codes);
  if (!content || typeof Blob === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = buildRecoveryCodesFileName(now);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return true;
}
