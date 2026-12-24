/**
 * 公开账号 ALTCHA 人机挑战的浏览器端轻量求解器。
 * 服务端签发 PoW 挑战（hex(SHA-256(salt + ":" + number)) 的原像搜索），本模块仅用
 * WebCrypto 暴力求解，并按服务端契约在挑战 JSON 上追加 number 后整体 Base64 回传；
 * 不引入第三方前端资产，任何字段缺失或求解失败即抛出，不降级放行。
 */

export interface PublicAccountChallenge {
  payload: string;
  expiresIn?: number;
}

interface ChallengeFields {
  algorithm: string;
  challenge: string;
  maxnumber: number;
  salt: string;
  expiresAt: number;
  binding: Record<string, string>;
  signature: string;
}

const CHUNK_SIZE = 4096;
const MAX_NUMBER_LIMIT = 1_000_000_000;
const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function digestHex(input: string): Promise<string> {
  return crypto.subtle.digest('SHA-256', encoder.encode(input)).then(toHex);
}

function decodePayload(payload: string): ChallengeFields {
  let node: Partial<ChallengeFields>;
  try {
    node = JSON.parse(payload) as Partial<ChallengeFields>;
  } catch {
    throw new Error('人机挑战格式无效，请刷新重试');
  }
  const challenge = typeof node.challenge === 'string' ? node.challenge : '';
  const salt = typeof node.salt === 'string' ? node.salt : '';
  const maxnumber = typeof node.maxnumber === 'number' ? node.maxnumber : 0;
  if (node.algorithm !== 'SHA-256' || !/^[0-9a-f]{64}$/.test(challenge) || !salt) {
    throw new Error('人机挑战格式无效，请刷新重试');
  }
  if (maxnumber <= 0 || maxnumber > MAX_NUMBER_LIMIT) {
    throw new Error('人机挑战难度无效，请刷新重试');
  }
  return node as ChallengeFields;
}

function encodeSolution(fields: ChallengeFields, number: number): string {
  const solved = JSON.stringify({ ...fields, number });
  const bytes = encoder.encode(solved);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** 求解挑战并返回可直接作为 challengeResponse 提交的 Base64 应答。 */
export async function solvePublicAccountChallenge(challenge: PublicAccountChallenge): Promise<string> {
  const fields = decodePayload(challenge.payload);
  for (let base = 0; base <= fields.maxnumber; base += CHUNK_SIZE) {
    const upper = Math.min(base + CHUNK_SIZE - 1, fields.maxnumber);
    const candidates: Promise<[number, string]>[] = [];
    for (let number = base; number <= upper; number += 1) {
      candidates.push(digestHex(`${fields.salt}:${number}`).then((hex) => [number, hex] as [number, string]));
    }
    // 分块串行等待是 PoW 搜索的内在形态：全量并发会一次性派生百万级 SubtleCrypto 任务。
    // eslint-disable-next-line no-await-in-loop
    const results = await Promise.all(candidates);
    const hit = results.find(([, hex]) => hex === fields.challenge);
    if (hit) {
      return encodeSolution(fields, hit[0]);
    }
  }
  throw new Error('人机挑战求解失败，请刷新重试');
}
