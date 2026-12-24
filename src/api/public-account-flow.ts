/**
 * 匿名账号流程的页面级凭证容器。
 * 仅同源 fetch，隔离管理 BFF 的租户、CSRF、401 恢复与重试；不写浏览器持久存储。
 */
import { solvePublicAccountChallenge } from './public-account-challenge';

export type PublicAccountPurpose = 'registration' | 'password-reset';
type Action = 'SEND_CODE' | 'COMPLETE';
type Fields = Record<string, string | boolean>;
export interface CompleteOptions {
  startMethod?: 'password';
}
interface FlowReply {
  flowId?: string;
  csrfToken?: string;
  actionTicket?: string;
  ticketExpiresAt?: number;
  nextAction?: string;
  status?: string;
  message?: string;
  challengeRequired?: boolean;
  challenge?: { payload: string; expiresIn: number };
}

/** 服务端启用挑战但签发失败时保持待换发状态（null），下次动作重新 start，绝不无挑战发码；空串表示服务端未启用。 */
function stashChallenge(started: FlowReply): string | null {
  if (started.challenge && started.challenge.payload) {
    return started.challenge.payload;
  }
  return started.challengeRequired ? null : '';
}

export class PublicAccountFlow {
  private flowId = '';

  private csrf = '';

  private ticket = '';

  private nextAction = '';

  private ticketExpiresAt = 0;

  private busy = false;

  private needsRecovery = false;

  private generation = 0;

  private resetCommitted = false;

  /** null 表示发码前必须先 start 换发挑战；空串表示服务端未启用挑战；非空为待消费的挑战报文。 */
  private pendingChallenge: string | null = null;

  private identifier = '';

  private boundTenant = '';

  private readonly tenant: () => string;

  private readonly purpose: PublicAccountPurpose;

  constructor(tenant: () => string, purpose: PublicAccountPurpose) {
    this.tenant = tenant;
    this.purpose = purpose;
  }

  /** 页面离开或方式/账号变更立即清理证明，未完成的异步响应不能重新填充已清状态。 */
  clear(): void {
    this.generation += 1;
    this.flowId = '';
    this.csrf = '';
    this.ticket = '';
    this.nextAction = '';
    this.identifier = '';
    this.boundTenant = '';
    this.ticketExpiresAt = 0;
    this.needsRecovery = false;
    this.resetCommitted = false;
    this.pendingChallenge = null;
  }

  /** 显式发码动作只发送一次；丢失响应后下一次用户动作先恢复，绝不自动重发邮件。 */
  async sendCode(identifier: string, challengeResponse = ''): Promise<void> {
    await this.exclusive(async () => {
      if (this.resetCommitted) throw new Error('密码修改已提交，请查询处理状态');
      if (this.identifier && this.identifier !== identifier) this.clear();
      this.identifier = identifier;
      if (!this.flowId) {
        const started = await this.request('start', this.purpose === 'registration' ? { method: 'email' } : { identifier });
        this.pendingChallenge = stashChallenge(started);
      } else if (this.pendingChallenge === null) {
        // 挑战一次性消费：既有流程重试先恢复许可（不带旧票据），再 start 换发新挑战。
        await this.prepare('SEND_CODE');
        const started = await this.request('start', this.purpose === 'registration' ? { method: 'email' } : { identifier });
        this.pendingChallenge = stashChallenge(started);
      }
      await this.prepare('SEND_CODE');
      let challenge = challengeResponse;
      if (!challenge && this.pendingChallenge) {
        const payload = this.pendingChallenge;
        // 提交即视为消费：无论发码请求成败，都不重放同一挑战应答。
        this.pendingChallenge = null;
        challenge = await solvePublicAccountChallenge({ payload });
      }
      await this.request('verification-code', { ...this.idFields(), identifier, challengeResponse: challenge || '' });
      this.pendingChallenge = null;
    });
  }

  /** 完成不自动重试；后续数据库恢复契约必须由服务端保证，浏览器不推断提交结果。 */
  async complete(fields: Fields, options: CompleteOptions = {}): Promise<FlowReply> {
    return this.exclusive(async () => {
      if (!this.flowId && this.purpose === 'registration' && options.startMethod === 'password') {
        this.identifier = String(fields.identifier);
        await this.request('start', { method: options.startMethod });
      }
      if (!this.flowId || fields.identifier !== this.identifier) throw new Error('公开账号流程已失效，请重新开始');
      const recovered = await this.prepare('COMPLETE');
      if (recovered) {
        if (!this.markResetCommitted(recovered)) this.clear();
        return recovered;
      }
      const result = await this.request('complete', { ...fields, ...this.idFields() });
      if (!this.markResetCommitted(result)) this.clear();
      return result;
    });
  }

  /** 只读查询既有流程，不提交密码、验证码或写入票据；不创建新流程。 */
  async recover(): Promise<FlowReply> {
    return this.exclusive(async () => {
      if (!this.flowId || !this.csrf) throw new Error('公开账号流程已失效，请重新开始');
      const result = await this.request('recover', { flowId: this.flowId, action: 'COMPLETE' }, true);
      this.markResetCommitted(result);
      return result;
    });
  }

  private isResetPending(result: FlowReply): boolean {
    return this.purpose === 'password-reset' && result.status === 'PASSWORD_RESET_PENDING' && result.nextAction === 'WAIT_FOR_REVOCATION';
  }

  private isResetCompleted(result: FlowReply): boolean {
    return this.purpose === 'password-reset' && result.status === 'PASSWORD_RESET_COMPLETED' && result.nextAction === 'LOGIN';
  }

  /** 只接受服务端恢复的固定终态；未知结果不恢复写入许可，也不推断完成。 */
  private markResetCommitted(result: FlowReply): boolean {
    const committed = this.isResetPending(result) || this.isResetCompleted(result);
    if (committed) {
      this.resetCommitted = true;
      this.ticket = '';
      this.ticketExpiresAt = 0;
      this.needsRecovery = true;
    }
    return committed;
  }

  private idFields(): Fields {
    return this.purpose === 'registration' ? { registrationId: this.flowId } : { resetId: this.flowId };
  }

  private async prepare(action: Action): Promise<FlowReply | undefined> {
    if (this.needsRecovery || this.nextAction !== action || this.ticketExpiresAt <= Date.now()) {
      const recovered = await this.request('recover', { flowId: this.flowId, action }, true);
      if (this.resetCommitted && !this.markResetCommitted(recovered)) {
        throw new Error('暂时无法确认处理结果，请稍后查询');
      }
      if (
        action === 'COMPLETE' &&
        (this.markResetCommitted(recovered) ||
          (this.purpose === 'registration' &&
            ((recovered.status === 'ACTIVE' && recovered.nextAction === 'LOGIN') ||
              (recovered.status === 'PENDING_APPROVAL' && recovered.nextAction === 'WAIT_FOR_APPROVAL'))))
      ) {
        return recovered;
      }
    }
    if (!this.csrf || !this.ticket || this.nextAction !== action) throw new Error('公开账号流程已失效，请重新开始');
    return undefined;
  }

  private async exclusive<T>(operation: () => Promise<T>): Promise<T> {
    if (this.busy) throw new Error('公开账号请求正在处理中');
    this.busy = true;
    if (this.boundTenant && this.boundTenant !== this.tenant()) this.clear();
    try {
      return await operation();
    } finally {
      this.busy = false;
    }
  }

  private async request(action: string, data: Fields, recovery = false): Promise<FlowReply> {
    const { generation } = this;
    const base = import.meta.env.VITE_APP_BASE_API || '';
    if (base && (!/^\/[A-Za-z0-9/_-]*$/.test(base) || base.includes('//'))) {
      throw new Error('公开账号入口必须使用同源代理');
    }
    const tenant = this.tenant();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(tenant)) throw new Error('公开账号租户无效');
    const prefix = `${base.replace(/\/$/, '')}/${encodeURIComponent(tenant)}/registration`;
    const path = this.purpose === 'password-reset' ? `${prefix}/password-reset/${action}` : `${prefix}/${action}`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (this.csrf) headers['X-Public-Account-CSRF'] = this.csrf;
    if (!recovery && this.ticket) headers['X-Public-Account-Ticket'] = this.ticket;
    try {
      const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        headers,
        body: JSON.stringify(data),
      });
      const result: FlowReply = await response.json();
      if (generation !== this.generation || tenant !== this.tenant()) throw new Error('公开账号流程已切换');
      // 包括 400/429 中的合法后继凭证；拒绝时未返回票据则下次显式动作先恢复。
      if (result.flowId) {
        this.flowId = result.flowId;
        this.boundTenant = tenant;
      }
      if (result.csrfToken) this.csrf = result.csrfToken;
      if (result.actionTicket) {
        this.ticket = result.actionTicket;
        this.nextAction = result.nextAction || '';
        this.ticketExpiresAt = result.ticketExpiresAt || 0;
        this.needsRecovery = false;
      }
      if (!response.ok) {
        if (!result.actionTicket) this.needsRecovery = true;
        throw new Error('公开账号请求被拒绝或已过期');
      }
      return result;
    } catch {
      if (generation === this.generation) this.needsRecovery = true;
      // 不传播响应体或 fetch 库上下文，避免凭证或密码进入通用错误日志。
      throw new Error('公开账号请求未完成，请稍后重试或重新开始');
    }
  }
}
