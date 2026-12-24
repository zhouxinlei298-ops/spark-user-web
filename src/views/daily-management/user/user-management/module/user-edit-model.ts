/**
 * 用户编辑表单模型与共享判定逻辑。
 *
 * <p>UserEdit 容器与 UserBasicInfoForm / UserRBACEdit 等子组件共用该模型定义，
 * 避免模型结构在多处重复维护导致字段漂移。</p>
 */
import { RBAC, RBAC_MODELS, createRbacData } from '@/types/RBAC';
import type { UploadFileModel } from '@sparkzxl/shared-types';

/** 与服务端 ProtectedFieldCode.USER_PHONE 对齐的保护字段编码（显式清空指令使用）。 */
export const USER_PHONE_FIELD_CODE = 'PHONE';

export interface UserEditFormModel {
  id: string | number | null;
  userCode: string;
  userType: string;
  rbacModel: string;
  username: string;
  name: string;
  nickname: string;
  organizationIdList: Array<string | number>;
  roleIdList: Array<string | number>;
  stationIdList: Array<string | number>;
  email: string;
  emailVerified: boolean;
  birthdate: string;
  gender: string;
  phoneNumber: string;
  phoneNumberVerified: boolean;
  address: string;
  /** 与服务端 UserSaveDTO 的 List<UploadFileModel> 对齐；空值必须是空数组，字符串会导致后端反序列化失败 */
  avatar: UploadFileModel[];
  positionStatus: number;
  status: boolean;
  rbacData: RBAC;
  customData: Record<string, unknown>;
  password?: string;
}

export const generateFormModel = (): UserEditFormModel => ({
  id: null,
  userCode: '',
  userType: '',
  // 新建默认 RBAC0：视觉默认高亮必须与表单值一致，否则未点选直接保存会被后端
  // 「未知权限模型」fail-closed 拒绝（002 演练 L-24）。RBAC0-only 用户类型在加载/切换时另行收敛。
  rbacModel: RBAC_MODELS.RBAC0,
  username: '',
  name: '',
  nickname: '',
  organizationIdList: [],
  roleIdList: [],
  stationIdList: [],
  email: '',
  emailVerified: false,
  birthdate: '',
  gender: '',
  phoneNumber: '',
  phoneNumberVerified: false,
  address: '',
  avatar: [],
  positionStatus: 1,
  status: true,
  rbacData: createRbacData(),
  customData: {},
});

/**
 * 判断 RBAC 配置中是否已存在任何有效授权数据。
 *
 * <p>用于切换权限模型 / 用户类型前判断操作是否会丢弃用户已配置的授权，
 * 有配置时必须先经用户确认。</p>
 */
export const hasRbacConfig = (rbac: RBAC): boolean =>
  Boolean(
    rbac.rbac0.organizationId ||
    rbac.rbac0.socialCreditCode ||
    rbac.rbac0.roleIdList.length > 0 ||
    rbac.rbac0.stationIdList.length > 0 ||
    rbac.rbac1.organizationIdList.length > 0 ||
    rbac.rbac1.roleIdList.length > 0 ||
    rbac.rbac2.dataList.length > 0,
  );

/**
 * 编辑提交时判断是否需要显式下发手机号清空指令。
 *
 * <p>详情接口不下发明文手机号（掩码或空），业务列更新又是 NOT_NULL 策略：
 * 仅提交空串不会清掉旧值，必须随请求携带 protectedClearFieldCodes。
 * 「加载时存在掩码值 + 提交时空」是唯一需要清空的形态；原本无号时提交空
 * 属于无操作，不下发指令。</p>
 */
export const shouldClearPhoneNumber = (originalPhoneNumber: string, submittedPhoneNumber: string): boolean =>
  originalPhoneNumber.trim() !== '' && submittedPhoneNumber.trim() === '';
