/**
 * 权限模型 / 用户类型切换的唯一决策入口。
 *
 * <p>旧实现用 watch 回滚模型值并靠布尔标志抑制确认弹窗，正确性依赖 watcher 的
 * 触发顺序：标志可能滞留导致用户后续主动切换被静默放行，且用户类型切换会无提示地
 * 清空已配置的授权。这里改为拦截更新事件、在函数内显式决策（直接应用 / 弹确认 /
 * 拒绝）；加载回显直接赋值模型、不经过这些入口，因此不再有时序耦合。</p>
 */
import { message as Message, Modal } from 'antdv-next';
import type { Ref } from 'vue';
import { RBAC, RBAC_MODELS, RBAC0_ONLY_USER_TYPES, RbacModel, createRbacData } from '@/types/RBAC';
import { hasRbacConfig } from './user-edit-model';

interface SwitchableModel {
  userType: string;
  rbacModel: string;
  rbacData: RBAC;
}

export function useRbacModelSwitch(formModel: Ref<SwitchableModel>) {
  const applyModel = (model: string) => {
    formModel.value.rbacModel = model;
    formModel.value.rbacData = createRbacData(formModel.value.userType);
  };

  /** 用户点击权限模型单选钮（模型值尚未变更） */
  const requestModelChange = (next: unknown) => {
    const model = typeof next === 'string' ? next : '';
    const current = formModel.value.rbacModel;
    if (!model || model === current) return;
    if (current === RBAC_MODELS.RBAC1) {
      Message.warning('RBAC1 的服务端写入尚未开放，暂不支持变更权限模型。');
      return;
    }
    // 以下两类选项在模板中已禁用，这里是兜底拦截（如编程式触发）。
    if (model === RBAC_MODELS.RBAC1) return;
    if (RBAC0_ONLY_USER_TYPES.has(formModel.value.userType) && model !== RBAC_MODELS.RBAC0) {
      Message.warning('当前用户类型仅支持 RBAC0。');
      return;
    }
    if (!hasRbacConfig(formModel.value.rbacData)) {
      applyModel(model);
      return;
    }
    Modal.confirm({
      title: '确认切换权限模型',
      content: '切换后会在保存时以新模型配置替换当前授权，是否继续？',
      okText: '继续切换',
      cancelText: '保留当前模型',
      onOk: () => applyModel(model),
    });
  };

  /** 用户在「用户类型」下拉选择新值（模型值尚未变更） */
  const requestUserTypeChange = (next: unknown) => {
    const userType = typeof next === 'string' ? next : '';
    if (!userType || userType === formModel.value.userType) return;
    if (!RBAC0_ONLY_USER_TYPES.has(userType)) {
      formModel.value.userType = userType;
      return;
    }
    // 切到仅支持 RBAC0 的类型：模型收敛为 RBAC0；已选非 RBAC0 模型或已有授权配置时需要用户确认。
    const currentModel = formModel.value.rbacModel as RbacModel;
    const willReset = hasRbacConfig(formModel.value.rbacData) || currentModel === RBAC_MODELS.RBAC1 || currentModel === RBAC_MODELS.RBAC2;
    const apply = () => {
      formModel.value.userType = userType;
      formModel.value.rbacModel = RBAC_MODELS.RBAC0;
      formModel.value.rbacData = createRbacData(userType);
    };
    if (!willReset) {
      apply();
      return;
    }
    Modal.confirm({
      title: '确认切换用户类型',
      content: '该用户类型仅支持 RBAC0 权限模型，切换后将重置已配置的授权数据，是否继续？',
      okText: '继续切换',
      cancelText: '保留当前设置',
      onOk: apply,
    });
  };

  return { requestModelChange, requestUserTypeChange };
}
