<template>
  <view class="user-detail-page">
    <view v-if="loading" class="loading-wrap"><text>加载中...</text></view>
    <view v-else-if="!user" class="empty-wrap"><text>未找到该用户</text></view>
    <view v-else class="detail-content">
      <!-- 基础信息卡片 -->
      <uni-card title="基础信息" :is-shadow="true" class="card">
        <view class="info-grid">
          <view class="info-item">
            <text class="label">用户ID</text>
            <text class="value mono">{{ user._id }}</text>
          </view>
          <view class="info-item">
            <text class="label">昵称</text>
            <text class="value">{{ user.nickname || user.username || '未设置' }}</text>
          </view>
          <view class="info-item">
            <text class="label">用户名</text>
            <text class="value">{{ user.username || '-' }}</text>
          </view>
          <view class="info-item">
            <text class="label">手机号</text>
            <text class="value">{{ user.mobile || '-' }}</text>
          </view>
          <view class="info-item">
            <text class="label">邮箱</text>
            <text class="value">{{ user.email || '-' }}</text>
          </view>
          <view class="info-item">
            <text class="label">微信号</text>
            <text class="value">{{ user.parent_info && user.parent_info.contact_wechat || '-' }}</text>
          </view>
          <view class="info-item">
            <text class="label">账号类型</text>
            <uni-tag :type="userTypeTag" size="small" :text="user.user_type || '普通用户'"></uni-tag>
          </view>
          <view class="info-item">
            <text class="label">角色</text>
            <text class="value">{{ user.role_display || user.role || '-' }}</text>
          </view>
          <view class="info-item">
            <text class="label">状态</text>
            <uni-tag :type="statusTagType" size="small" :text="statusText"></uni-tag>
          </view>
          <view class="info-item">
            <text class="label">注册时间</text>
            <text class="value">{{ formatDate(user.register_date) }}</text>
          </view>
          <view class="info-item">
            <text class="label">最后登录</text>
            <text class="value">{{ formatDate(user.last_login_date) }}</text>
          </view>
          <view class="info-item full">
            <text class="label">标签</text>
            <view class="tags-wrap">
              <uni-tag v-for="(t, i) in (user.tags || [])" :key="i" type="primary" inverted size="small" :text="t" style="margin: 0 6px 6px 0;"></uni-tag>
              <text v-if="!user.tags || !user.tags.length" class="muted">无</text>
            </view>
          </view>
        </view>
        <view v-if="user.avatar" class="avatar-wrap">
          <image :src="user.avatar" mode="aspectFill" class="avatar"></image>
        </view>
      </uni-card>

      <!-- 家长/学生信息 -->
      <uni-card v-if="user.parent_info && (user.parent_info.real_name || user.parent_info.student_name)" title="家长/学生信息" :is-shadow="true" class="card">
        <view class="info-grid">
          <view class="info-item"><text class="label">家长姓名</text><text class="value">{{ user.parent_info.real_name || '-' }}</text></view>
          <view class="info-item"><text class="label">学生姓名</text><text class="value">{{ user.parent_info.student_name || '-' }}</text></view>
          <view class="info-item"><text class="label">年级</text><text class="value">{{ user.parent_info.student_grade || '-' }}</text></view>
          <view class="info-item"><text class="label">科目</text><text class="value">{{ user.parent_info.subject || '-' }}</text></view>
        </view>
      </uni-card>

      <!-- 教师资料与钱包（仅老师） -->
      <uni-card v-if="isTeacher" title="教师资料与钱包" :is-shadow="true" class="card">
        <view v-if="teacherProfile" class="info-grid">
          <view class="info-item"><text class="label">显示名称</text><text class="value">{{ teacherProfile.display_name || '-' }}</text></view>
          <view class="info-item"><text class="label">科目</text><text class="value">{{ (teacherProfile.subjects || []).join('、') || '-' }}</text></view>
          <view class="info-item"><text class="label">时薪</text><text class="value">¥{{ teacherProfile.hourly_rate || '-' }}/时</text></view>
          <view class="info-item"><text class="label">审核状态</text><text class="value">{{ teacherProfile.audit_status === 'approved' ? '已通过' : teacherProfile.audit_status === 'rejected' ? '已拒绝' : '待审核' }}</text></view>
        </view>
        <view v-else class="muted">暂无教师资料</view>
        <view v-if="teacherWallet" style="margin-top:12px;padding-top:12px;border-top:1px solid #eee;">
          <view class="wallet-row">
            <text class="label">可提现余额</text>
            <text class="value highlight">¥{{ Number(teacherWallet.balance || 0).toFixed(2) }}</text>
          </view>
          <view class="wallet-row">
            <text class="label">累计收入</text>
            <text class="value">¥{{ Number(teacherWallet.total_income || 0).toFixed(2) }}</text>
          </view>
          <view class="wallet-row">
            <text class="label">累计提现</text>
            <text class="value">¥{{ Number(teacherWallet.total_withdraw || 0).toFixed(2) }}</text>
          </view>
        </view>
        <view v-else-if="isTeacher" class="muted" style="margin-top:8px;">暂无钱包数据</view>
      </uni-card>

      <!-- 预约记录 -->
      <uni-card title="预约记录" :is-shadow="true" class="card">
        <view class="section-header">
          <text>共 {{ appointments.length }} 条</text>
          <button size="mini" type="primary" @click="goAppointmentList">预约列表</button>
        </view>
        <view v-if="appointments.length" class="table-wrap">
          <view class="row head">
            <text class="col type">类型</text>
            <text class="col status">状态</text>
            <text class="col amount">金额</text>
            <text class="col time">时间</text>
            <text class="col act">操作</text>
          </view>
          <view v-for="a in appointments.slice(0, 10)" :key="a._id" class="row">
            <text class="col type">{{ (a.course_type || a.type) === 'trial' ? '试课' : '正式' }}</text>
            <text class="col status">{{ getAppointmentStatusText(a.status) }}</text>
            <text class="col amount">¥{{ Number(a.total_amount || 0).toFixed(2) }}</text>
            <text class="col time">{{ a.date }} {{ a.start_time || '' }}</text>
            <text class="col act link" @click="goAppointmentDetail(a._id)">详情</text>
          </view>
        </view>
        <view v-else class="muted">暂无预约</view>
      </uni-card>

      <!-- 聊天会话 -->
      <uni-card title="聊天会话" :is-shadow="true" class="card">
        <view class="section-header">
          <text>共 {{ conversations.length }} 个会话</text>
          <button size="mini" type="primary" @click="goChatList">会话列表</button>
        </view>
        <view v-if="conversations.length" class="table-wrap">
          <view class="row head">
            <text class="col">预约ID</text>
            <text class="col">对方</text>
            <text class="col">状态</text>
            <text class="col act">操作</text>
          </view>
          <view v-for="c in conversations.slice(0, 10)" :key="c._id" class="row">
            <text class="col mono small">{{ c.appointment_id || '-' }}</text>
            <text class="col">{{ c.other_nickname || (user._id === c.parent_id ? '教师' : '家长') }}</text>
            <text class="col">{{ c.status || 'active' }}</text>
            <text class="col act link" @click="goChatMessages(c._id)">消息</text>
          </view>
        </view>
        <view v-else class="muted">暂无会话</view>
      </uni-card>

      <view class="action-bar">
        <button type="primary" @click="goEdit">编辑用户</button>
        <button @click="goBack">返回列表</button>
      </view>
    </view>
  </view>
</template>

<script>
  const db = uniCloud.database()

  export default {
    data() {
      return {
        userId: '',
        loading: true,
        user: null,
        teacherProfile: null,
        teacherWallet: null,
        appointments: [],
        conversations: []
      }
    },
    computed: {
      isTeacher() {
        const u = this.user
        return u && (u.user_type === '老师' || u.role === 'teacher')
      },
      userTypeTag() {
        const t = this.user && this.user.user_type
        if (t === '家长') return 'success'
        if (t === '老师') return 'primary'
        if (t === '后台账号') return 'error'
        return 'default'
      },
      statusText() {
        const s = this.user && this.user.status
        const map = { 0: '正常', 1: '禁用', 2: '审核中', 3: '审核拒绝' }
        return map[Number(s)] || '未知'
      },
      statusTagType() {
        const s = this.user && this.user.status
        const map = { 0: 'success', 1: 'error', 2: 'warning', 3: 'error' }
        return map[Number(s)] || 'default'
      }
    },
    onLoad(options) {
      if (options.id) {
        this.userId = options.id
        this.loadAll()
      } else {
        this.loading = false
      }
    },
    methods: {
      async loadAll() {
        this.loading = true
        try {
          const userRes = await db.collection('uni-id-users').doc(this.userId).get()
          const userList = userRes.result?.data || userRes.data || []
          this.user = userList[0] || null
          if (!this.user) {
            this.loading = false
            return
          }
          const uid = this.userId
          const [profileRes, walletRes, aptRes, convRes] = await Promise.all([
            db.collection('teacher-profiles').where({ teacher_id: uid }).limit(1).get(),
            db.collection('teacher-wallet').where({ teacher_id: uid }).limit(1).get(),
            db.collection('appointments').where(db.command.or({ parent_id: uid }, { teacher_id: uid })).orderBy('create_time', 'desc').limit(50).get(),
            db.collection('chat-conversations').where(db.command.or({ parent_id: uid }, { teacher_id: uid })).orderBy('update_time', 'desc').limit(50).get()
          ])
          this.teacherProfile = (profileRes.result?.data || profileRes.data || [])[0] || null
          this.teacherWallet = (walletRes.result?.data || walletRes.data || [])[0] || null
          this.appointments = aptRes.result?.data || aptRes.data || []
          const convList = convRes.result?.data || convRes.data || []
          this.conversations = convList
        } catch (e) {
          console.error('load user detail error', e)
          uni.showToast({ title: '加载失败', icon: 'none' })
        }
        this.loading = false
      },
      formatDate(v) {
        if (!v) return '-'
        const d = v.seconds ? new Date(v.seconds * 1000) : new Date(v)
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
      },
      getAppointmentStatusText(s) {
        const map = { pending_payment: '待支付', pending_confirm: '待确认', confirmed: '已确认', in_progress: '进行中', completed: '已完成', cancelled: '已取消', refunded: '已退款', refunding: '退款中' }
        return map[s] || s || '-'
      },
      goAppointmentList() {
        uni.navigateTo({ url: '/pages/appointments/list' })
      },
      goAppointmentDetail(id) {
        uni.navigateTo({ url: '/pages/appointments/detail?id=' + id })
      },
      goChatList() {
        uni.navigateTo({ url: '/pages/chat-conversations/list' })
      },
      goChatMessages(convId) {
        uni.navigateTo({ url: '/pages/chat-messages/list?conversation_id=' + convId })
      },
      goEdit() {
        uni.navigateTo({ url: '/pages/system/user/edit?id=' + this.userId })
      },
      goBack() {
        uni.navigateBack()
      }
    }
  }
</script>

<style scoped>
  .user-detail-page { padding: 12px; background: #f5f5f5; min-height: 100vh; }
  .loading-wrap, .empty-wrap { padding: 40px; text-align: center; color: #999; }
  .card { margin-bottom: 12px; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; }
  .info-item { display: flex; flex-direction: column; gap: 4px; }
  .info-item.full { grid-column: 1 / -1; }
  .label { font-size: 12px; color: #999; }
  .value { font-size: 14px; color: #333; }
  .value.mono { font-family: monospace; font-size: 12px; word-break: break-all; }
  .value.highlight { color: #19be6b; font-weight: bold; }
  .muted { color: #999; font-size: 13px; }
  .tags-wrap { display: flex; flex-wrap: wrap; align-items: center; }
  .avatar-wrap { margin-top: 10px; }
  .avatar { width: 80px; height: 80px; border-radius: 8px; }
  .wallet-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
  .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .table-wrap { font-size: 13px; }
  .row { display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
  .row.head { font-weight: bold; color: #666; }
  .col { flex: 1; min-width: 0; }
  .col.type { max-width: 56px; }
  .col.status { max-width: 72px; }
  .col.amount { max-width: 80px; }
  .col.time { max-width: 120px; }
  .col.act { max-width: 60px; }
  .col.small { font-size: 11px; }
  .col.mono { font-family: monospace; }
  .link { color: #2979ff; cursor: pointer; }
  .action-bar { display: flex; gap: 12px; margin-top: 16px; padding: 12px 0; }
  .action-bar button { flex: 1; }
</style>
