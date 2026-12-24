/** Creation-only identifier rules; the server and global unique index remain authoritative. */
export function applicationIdError(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return '应用标识格式无效';
  const id = value.trim();
  if (!id) return undefined;
  if (!/^[a-z][a-z0-9-]{0,63}$/.test(id)) return '须以小写字母开头，仅支持小写字母、数字和连字符，长度不超过64';
  if (/^ap[0-9]+$/i.test(id)) return '不能占用系统自动生成的AP数字命名空间';
  return undefined;
}
