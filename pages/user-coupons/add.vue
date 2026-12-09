<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="role" label="角色" required>
        <uni-data-checkbox v-model="formData.role" :localdata="formOptions.role_localdata" @change="onRoleChange"></uni-data-checkbox>
      </uni-forms-item>

      <uni-forms-item label="查找用户" required>
        <view class="user-search-box">
          <view class="user-search-row">
            <uni-easyinput
              v-model="userKeyword"
              placeholder="输入昵称 / 用户名 / 手机号 / 用户ID"
              @confirm="searchUsers"
            ></uni-easyinput>
            <button type="primary" size="mini" class="search-btn" :loading="userSearching" @click="searchUsers">查询</button>
          </view>
          <view v-if="userSearchTip" class="user-search-tip">{{ userSearchTip }}</view>
          <view v-if="userResults.length" class="user-result-list">
            <view
              v-for="item in userResults"
              :key="item._id"
              class="user-result-item"
              :class="{ active: formData.user_id === item._id }"
              @click="selectUser(item)"
            >
              <view class="user-result-main">
                <text class="user-name">{{ item.display_name }}</text>
                <text class="user-role">{{ item.role_text }}</text>
              </view>
              <view class="user-result-sub">用户名：{{ item.username || '-' }}</view>
              <view class="user-result-sub">手机：{{ item.mobile || '-' }}</view>
              <view class="user-result-sub">ID：{{ item._id }}</view>
            </view>
          </view>
        </view>
      </uni-forms-item>

      <uni-forms-item name="user_id" label="用户ID" required>
        <uni-easyinput
          placeholder="可通过上方昵称查询自动回填，也可手动粘贴 uid"
          v-model="formData.user_id"
        ></uni-easyinput>
        <view v-if="selectedUser" class="selected-user">
          已选：{{ selectedUser.display_name }}
          （{{ selectedUser.role_text }}）
          <text v-if="selectedUser.mobile"> · {{ selectedUser.mobile }}</text>
        </view>
      </uni-forms-item>

      <uni-forms-item name="coupon_id" label="优惠券" required>
        <uni-data-select
          v-model="formData.coupon_id"
          :localdata="formOptions.coupon_localdata"
          placeholder="请选择优惠券模板"
        ></uni-data-select>
      </uni-forms-item>
      <uni-forms-item name="source" label="来源">
        <uni-data-checkbox v-model="formData.source" :localdata="formOptions.source_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="状态">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="remark" label="备注">
        <uni-easyinput type="textarea" placeholder="备注信息（例如活动名称、运营说明）" v-model="formData.remark"></uni-easyinput>
      </uni-forms-item>
      <view class="uni-button-group">
        <button type="primary" class="uni-button" style="width: 120px;" @click="submit">发放优惠券</button>
        <navigator open-type="navigateBack" style="margin-left: 15px;">
          <button class="uni-button" style="width: 100px;">返回</button>
        </navigator>
      </view>
    </uni-forms>
  </view>
</template>

<script>
  import { validator } from '../../js_sdk/validator/user-coupons.js';
  import { searchUsersByKeyword } from '../../js_sdk/utils/userSearch.js';

  const db = uniCloud.database();
  const dbCollectionName = 'user-coupons';

  function getValidator(fields) {
    const result = {}
    for (let key in validator) {
      if (fields.includes(key)) {
        result[key] = validator[key]
      }
    }
    return result
  }

  export default {
    data() {
      const formData = {
        user_id: '',
        role: 'parent',
        coupon_id: '',
        source: 'manual',
        status: 'unused',
        order_id: '',
        issue_time: null,
        use_time: null,
        remark: ''
      }
      return {
        formData,
        userKeyword: '',
        userSearching: false,
        userSearchTip: '',
        userResults: [],
        selectedUser: null,
        formOptions: {
          coupon_localdata: [],
          allCoupons: [],
          role_localdata: [
            { value: 'parent', text: '家长' },
            { value: 'teacher', text: '教师' }
          ],
          source_localdata: [
            { value: 'system', text: '系统' },
            { value: 'invite', text: '邀请奖励' },
            { value: 'manual', text: '手动发放' }
          ],
          status_localdata: [
            { value: 'unused', text: '未使用' },
            { value: 'used', text: '已使用' },
            { value: 'expired', text: '已过期' }
          ]
        },
        rules: {
          ...getValidator(Object.keys(formData))
        }
      }
    },
    onLoad() {
      db.collection('coupons')
        .field('name,_id,status,target_role,type,amount,discount,min_spend')
        .get()
        .then(res => {
          const list = (res.result && res.result.data) || []
          this.formOptions.allCoupons = list
          this.refreshCouponOptions()
        })
        .catch(err => {
          uni.showModal({
            content: err.message || '加载优惠券模板失败',
            showCancel: false
          })
        })
    },
    onReady() {
      this.$refs.form.setRules(this.rules)
    },
    methods: {
      formatCouponLabel(item) {
        const roleText = item.target_role === 'teacher' ? '教师' : item.target_role === 'all' ? '全部' : '家长'
        const amountText = item.type === 'amount'
          ? `减¥${Number(item.amount || 0).toFixed(2)}`
          : `${(Number(item.discount || 0) * 10).toFixed(1)}折`
        const minText = Number(item.min_spend || 0) > 0 ? `满¥${Number(item.min_spend).toFixed(2)}` : '无门槛'
        const statusText = item.status === 'inactive' ? '（已停用）' : ''
        return `${item.name}｜${roleText}｜${amountText}｜${minText}${statusText}`
      },
      refreshCouponOptions() {
        const role = this.formData.role
        const list = (this.formOptions.allCoupons || []).filter(item => {
          const roleOk = !item.target_role || item.target_role === role || item.target_role === 'all'
          return roleOk && item.status === 'active'
        })
        this.formOptions.coupon_localdata = list.map(item => ({
          value: item._id,
          text: this.formatCouponLabel(item)
        }))
        if (this.formData.coupon_id && !list.some(item => item._id === this.formData.coupon_id)) {
          this.formData.coupon_id = ''
        }
      },
      onRoleChange() {
        this.refreshCouponOptions()
        this.userResults = []
        this.userSearchTip = ''
        if (this.selectedUser && this.selectedUser.role && this.selectedUser.role !== this.formData.role) {
          this.selectedUser = null
          this.formData.user_id = ''
        }
      },
      normalizeRoleValue(value) {
        if (Array.isArray(value)) {
          if (value.includes('teacher')) return 'teacher'
          if (value.includes('parent')) return 'parent'
          return value[0] || 'parent'
        }
        return value === 'teacher' || value === 'parent' ? value : 'parent'
      },
      async searchUsers() {
        const kw = String(this.userKeyword || '').trim()
        if (!kw) {
          this.userSearchTip = '请输入昵称、用户名、手机号或用户ID'
          this.userResults = []
          return
        }
        this.userSearching = true
        this.userSearchTip = '查询中...'
        try {
          const role = this.normalizeRoleValue(this.formData.role)
          this.formData.role = role
          const list = await searchUsersByKeyword(kw, {
            role,
            limit: 30
          })
          this.userResults = list
          if (!list.length) {
            this.userSearchTip = `未找到与「${kw}」匹配的用户，请确认昵称/用户名后重试，或直接粘贴用户ID`
          } else {
            const roleMismatch = list.some(item => item.role && item.role !== role)
            this.userSearchTip = roleMismatch
              ? `找到 ${list.length} 个用户（含其他角色），点击选择`
              : `找到 ${list.length} 个用户，点击选择`
          }
        } catch (e) {
          console.error('[user-coupons/add] searchUsers failed:', e)
          this.userResults = []
          this.userSearchTip = e.message || e.errMsg || '查询失败，请检查网络或权限后重试'
          uni.showToast({ title: '查询失败', icon: 'none' })
        } finally {
          this.userSearching = false
        }
      },
      selectUser(item) {
        if (!item || !item._id) return
        this.selectedUser = item
        this.formData.user_id = item._id
        if (item.role === 'parent' || item.role === 'teacher') {
          this.formData.role = item.role
          this.refreshCouponOptions()
        }
        uni.showToast({ title: '已选择用户', icon: 'success' })
      },
      submit() {
        uni.showLoading({ mask: true })
        this.$refs.form.validate().then(res => {
          return this.submitForm(res)
        }).catch(() => {
        }).finally(() => {
          uni.hideLoading()
        })
      },
      normalizeEnum(value, fallback = '') {
        if (Array.isArray(value)) return value[0] || fallback
        return typeof value === 'string' ? value : fallback
      },
      async submitForm(value) {
        const payload = { ...value }
        payload.user_id = String(payload.user_id || '').trim()
        payload.role = this.normalizeEnum(payload.role, 'parent')
        payload.source = this.normalizeEnum(payload.source, 'manual')
        payload.status = this.normalizeEnum(payload.status, 'unused')
        payload.coupon_id = String(payload.coupon_id || '').trim()

        if (!payload.user_id) {
          uni.showModal({ content: '请先通过昵称查询并选择用户，或填写用户ID', showCancel: false })
          return Promise.reject(new Error('缺少用户ID'))
        }
        if (!payload.coupon_id) {
          uni.showModal({ content: '请选择优惠券模板', showCancel: false })
          return Promise.reject(new Error('缺少优惠券'))
        }

        const coupon = (this.formOptions.allCoupons || []).find(item => item._id === payload.coupon_id)
        if (!coupon) {
          uni.showModal({ content: '优惠券模板不存在，请刷新后重试', showCancel: false })
          return Promise.reject(new Error('优惠券模板不存在'))
        }
        if (coupon.status && coupon.status !== 'active') {
          uni.showModal({ content: '该优惠券模板已停用，无法发放。请先启用模板或更换其他券。', showCancel: false })
          return Promise.reject(new Error('优惠券已停用'))
        }
        if (coupon.target_role && coupon.target_role !== 'all' && coupon.target_role !== payload.role) {
          uni.showModal({
            content: '所选优惠券模板与发放角色不一致，请重新选择',
            showCancel: false
          })
          return Promise.reject(new Error('优惠券角色不匹配'))
        }

        try {
          const userRes = await db.collection('uni-id-users').doc(payload.user_id).field('_id,role,nickname,username,mobile').get()
          const user = ((userRes.result && userRes.result.data) || userRes.data || [])[0]
          if (!user) {
            uni.showModal({
              content: '用户ID不存在，请通过昵称重新查询选择',
              showCancel: false
            })
            return Promise.reject(new Error('用户不存在'))
          }
          const rawRole = user.role
          const userRole = Array.isArray(rawRole)
            ? (rawRole.includes('teacher') ? 'teacher' : rawRole.includes('parent') ? 'parent' : rawRole[0])
            : rawRole
          if (userRole === 'parent' || userRole === 'teacher') {
            if (payload.role !== userRole) {
              payload.role = userRole
              uni.showToast({ title: `已按用户角色改为${userRole === 'teacher' ? '教师' : '家长'}`, icon: 'none' })
            }
          }
          this.selectedUser = {
            _id: user._id,
            display_name: user.nickname || user.username || user._id,
            role: userRole,
            role_text: userRole === 'teacher' ? '教师' : userRole === 'parent' ? '家长' : '未知',
            mobile: user.mobile || ''
          }
        } catch (e) {
          uni.showModal({
            content: e.message || '校验用户失败，请确认用户ID正确',
            showCancel: false
          })
          return Promise.reject(e)
        }

        delete payload.issue_time
        delete payload.use_time
        delete payload.order_id
        return db.collection(dbCollectionName).add(payload).then(async () => {
          try {
            const couponItem = (this.formOptions.coupon_localdata || []).find(
              c => c.value === payload.coupon_id
            )
            const couponName = couponItem ? couponItem.text.replace('（已停用）', '') : (coupon.name || '优惠券')
            const couponPath = payload.role === 'teacher' ? '/pages-teacher/coupon/list' : '/pages/coupon/list'

            await db.collection('system-messages').add({
              user_id: payload.user_id,
              type: 'system',
              title: '您收到一张新的优惠券',
              content: `优惠券：${couponName}，请在“我的优惠券”中查看并在有效期内使用。`,
              action: {
                type: 'navigate',
                path: couponPath,
                params: {}
              }
            })
          } catch (msgErr) {
            console.error('[user-coupons/add] 发送系统消息失败:', msgErr)
          }

          uni.showToast({ title: '发放成功' })
          this.getOpenerEventChannel().emit('refreshData')
          setTimeout(() => uni.navigateBack(), 500)
        }).catch(err => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        })
      }
    }
  }
</script>

<style scoped>
.user-search-box {
  width: 100%;
}
.user-search-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.user-search-row :deep(.uni-easyinput) {
  flex: 1;
}
.search-btn {
  flex-shrink: 0;
}
.user-search-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #888;
}
.user-result-list {
  margin-top: 8px;
  max-height: 280px;
  overflow-y: auto;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
}
.user-result-item {
  padding: 10px 12px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}
.user-result-item:last-child {
  border-bottom: none;
}
.user-result-item.active {
  background: #e8f4ff;
}
.user-result-main {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #222;
}
.user-role {
  font-size: 12px;
  color: #4A90E2;
  background: #eef6ff;
  padding: 1px 6px;
  border-radius: 10px;
}
.user-result-sub {
  font-size: 12px;
  color: #888;
  line-height: 1.5;
}
.selected-user {
  margin-top: 6px;
  font-size: 12px;
  color: #07c160;
}
</style>
