/**
 * 审核页进入守卫：无后台身份则提示并回首页
 * 普通管理员可浏览全部页面；此处仅拦非员工账号
 */
import { isStaff, hasPermission, isSuperAdmin } from '@/js_sdk/utils/adminAccess.js'

export function requireAuditAccess(vm, permission) {
  const userInfo = (vm.$uniIdPagesStore && vm.$uniIdPagesStore.store && vm.$uniIdPagesStore.store.userInfo) || {}
  // 有指定权限或超管/员工均可进入审核页（普通管理员默认持有审核权限）
  const ok = isSuperAdmin(userInfo) ||
    (permission ? hasPermission(userInfo, permission) : false) ||
    isStaff(userInfo)
  if (ok) return true
  uni.showModal({
    title: '无访问权限',
    content: '当前账号无权访问后台功能。',
    showCancel: false,
    success: () => {
      uni.reLaunch({ url: '/pages/index/index' })
    }
  })
  return false
}

/** 删除前校验：仅超管可删 */
export function requireDeleteAccess(vm) {
  const userInfo = (vm.$uniIdPagesStore && vm.$uniIdPagesStore.store && vm.$uniIdPagesStore.store.userInfo) || {}
  if (isSuperAdmin(userInfo)) return true
  uni.showToast({ title: '普通管理员不能删除数据', icon: 'none' })
  return false
}
