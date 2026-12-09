/**
 * 优惠活动类型与表单归一化
 */

export const ACTIVITY_TYPES = [
  { value: 'register_reward', text: '首次注册送券' },
  { value: 'login_reward', text: '登录送券' },
  { value: 'invite_reward', text: '邀请送券' },
  { value: 'flash_sale', text: '限时抢券' }
]

export const ACTIVITY_TYPE_HINTS = {
  register_reward: '用户第一次选择角色并完成注册时自动发放，老用户登录不会再发。适合新用户礼包。',
  login_reward: '每次登录都会尝试发放，受「每人限领」限制。限领设为 1 时效果接近只发一次。',
  invite_reward: '邀请关系绑定成功后，按邀请活动规则发放。',
  flash_sale: '限时活动配置，当前不会自动发放，可用于运营标记。'
}

export function activityTypeText(type) {
  const hit = ACTIVITY_TYPES.find((item) => item.value === type)
  return hit ? hit.text : (type || '-')
}

export function pickEnum(value, fallback = '') {
  if (Array.isArray(value)) return value[0] || fallback
  return typeof value === 'string' && value ? value : fallback
}

export function normalizeActivityFormPayload(value) {
  const payload = { ...value }
  // create_time 由 schema forceDefaultValue 写入，客户端传值会报「不与默认值匹配」
  delete payload._id
  delete payload.create_time
  payload.type = pickEnum(payload.type, 'register_reward')
  payload.target_role = pickEnum(payload.target_role, 'parent')
  payload.status = pickEnum(payload.status, 'active')
  payload.coupon_id = String(payload.coupon_id || '').trim()

  if (payload.start_time) {
    payload.start_time = new Date(payload.start_time).getTime()
  } else {
    delete payload.start_time
  }
  if (payload.end_time) {
    const end = new Date(payload.end_time)
    if (end.getHours() === 0 && end.getMinutes() === 0 && end.getSeconds() === 0) {
      payload.end_time = end.getTime() + 24 * 60 * 60 * 1000 - 1
    } else {
      payload.end_time = end.getTime()
    }
  } else {
    delete payload.end_time
  }

  payload.total_stock = payload.total_stock !== '' && payload.total_stock != null
    ? parseInt(payload.total_stock, 10)
    : -1
  payload.per_user_limit = payload.per_user_limit !== '' && payload.per_user_limit != null
    ? parseInt(payload.per_user_limit, 10)
    : 1
  if (Number.isNaN(payload.total_stock)) payload.total_stock = -1
  if (Number.isNaN(payload.per_user_limit)) payload.per_user_limit = 1
  payload.update_time = Date.now()
  return payload
}
