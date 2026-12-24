/**
 * 判断给定内容是否为受支持的 otpauth URI。
 *
 * @param value 待判断内容
 * @returns totp/hotp 类型的 otpauth URI 返回 true
 */
export function isOtpAuthUri(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return false;
  return /^otpauth:\/\/(totp|hotp)\//i.test(value.trim());
}
