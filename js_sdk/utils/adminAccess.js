/**
 * 后台分级权限（菜单/页面）
 * - admin：超级管理员，全部能力
 * - auditor：普通管理员，可看全部菜单与数据，可审核，不可删除
 *
 * 权限点需与 uni-id-permissions / uni-id-roles.permission 一致
 */

export const PERMISSION = {
  AUDIT_TEACHER: 'AUDIT_TEACHER',
  AUDIT_REFUND: 'AUDIT_REFUND',
  AUDIT_RECRUITMENT: 'AUDIT_RECRUITMENT'
}

export function getUserRoles(userInfo = {}) {
  const role = userInfo.role
  if (Array.isArray(role)) return role.filter(Boolean).map(String)
  if (role) return [String(role)]
  return []
}

export function getUserPermissions(userInfo = {}) {
  const permission = userInfo.permission
  if (Array.isArray(permission)) return permission.filter(Boolean).map(String)
  if (permission) return [String(permission)]
  return []
}

export function isSuperAdmin(userInfo = {}) {
  return getUserRoles(userInfo).includes('admin')
}

/** 普通管理员 / 审核员 */
export function isAuditor(userInfo = {}) {
  return getUserRoles(userInfo).includes('auditor')
}

/** 任意后台员工（超管或审核员） */
export function isStaff(userInfo = {}) {
  return isSuperAdmin(userInfo) || isAuditor(userInfo) || getUserPermissions(userInfo).length > 0
}

/** 仅超管可删除业务数据 */
export function canDeleteData(userInfo = {}) {
  return isSuperAdmin(userInfo)
}

export function hasPermission(userInfo = {}, name) {
  if (!name) return isSuperAdmin(userInfo)
  return isSuperAdmin(userInfo) || getUserPermissions(userInfo).includes(name)
}

export function hasAnyPermission(userInfo = {}, names = []) {
  if (isSuperAdmin(userInfo)) return true
  const list = Array.isArray(names) ? names : [names]
  const perms = getUserPermissions(userInfo)
  return list.some((n) => perms.includes(n))
}

export function canAccessPath(userInfo = {}, path = '') {
  // 普通管理员可浏览全部页面；删除能力由 UI / schema 另行限制
  return isStaff(userInfo)
}

/**
 * 过滤 staticMenu：
 * - 超管 / 普通管理员：全部可见
 * - 无后台角色：隐藏静态业务菜单
 */
export function filterStaticMenuByAccess(menuList = [], userInfo = {}) {
  if (isStaff(userInfo)) return menuList
  return []
}
