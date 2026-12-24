import { describe, expect, it } from 'vitest';
import { generateFormModel, shouldClearPhoneNumber } from './user-edit-model';

/**
 * 用户编辑表单模型回归锁。
 *
 * 服务端 avatar 契约是 UploadFileModel[]；空值必须是空数组，
 * 字符串空串会被 Jackson 反序列化拒绝（新建用户 JSON parse error 的根因）。
 */
describe('user-edit-model', () => {
  it('avatar 空值为空数组', () => {
    const model = generateFormModel();
    expect(model.avatar).toEqual([]);
  });

  it('联系方式等字符串字段保持字符串空串初值', () => {
    const model = generateFormModel();
    expect(model.email).toBe('');
    expect(model.phoneNumber).toBe('');
    expect(model.address).toBe('');
  });

  // 详情接口只回掩码/空手机号，业务列又是 NOT_NULL 更新策略：
  // 「加载时存在掩码值 + 提交时空」必须显式下发 protectedClearFieldCodes 才能真正清掉旧值。
  describe('shouldClearPhoneNumber', () => {
    it('原值为掩码且提交为空时需要清空指令', () => {
      expect(shouldClearPhoneNumber('188****0664', '')).toBe(true);
    });

    it('原值为明文形态（理论不出现）也按存在处理', () => {
      expect(shouldClearPhoneNumber('18800000664', ' ')).toBe(true);
    });

    it('原值为空时提交空属于无操作，不下发指令', () => {
      expect(shouldClearPhoneNumber('', '')).toBe(false);
    });

    it('提交了新值（含掩码原样回传）不下发指令', () => {
      expect(shouldClearPhoneNumber('188****0664', '188****0664')).toBe(false);
      expect(shouldClearPhoneNumber('188****0664', '13912345678')).toBe(false);
    });
  });
});
