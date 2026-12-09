<template>
  <view class="fix-top-window">
    <view class="admin-page-header">
      <view class="admin-page-title-group">
        <text class="admin-page-title">退款审核</text>
        <text class="admin-page-sub">集中处理退款申请，可跳转订单详情与聊天记录</text>
      </view>
      <view class="admin-page-actions">
        <input
          class="search-input"
          type="text"
          v-model="keyword"
          placeholder="搜索昵称/用户名/订单号/退款单ID/用户ID"
          @confirm="onSearch"
        />
        <button class="uni-button" size="mini" type="default" @click="onSearch">搜索</button>
        <button class="uni-button" size="mini" type="default" @click="refresh">刷新</button>
      </view>
    </view>

    <view class="admin-page">
      <view class="admin-metric-row">
        <view class="admin-metric admin-metric-primary kpi-click" @click="onTab('all')">
          <text class="admin-metric-label">全部退款</text>
          <text class="admin-metric-value">{{ kpi.total }}</text>
        </view>
        <view class="admin-metric admin-metric-warning kpi-click" @click="onTab('actionable')">
          <text class="admin-metric-label">待平台审核</text>
          <text class="admin-metric-value">{{ kpi.actionable }}</text>
        </view>
        <view class="admin-metric admin-metric-info kpi-click" @click="onTab('waiting_teacher')">
          <text class="admin-metric-label">待教师处理</text>
          <text class="admin-metric-value">{{ kpi.waiting_teacher }}</text>
        </view>
        <view class="admin-metric admin-metric-success kpi-click" @click="onTab('success')">
          <text class="admin-metric-label">退款成功</text>
          <text class="admin-metric-value">{{ kpi.success }}</text>
        </view>
        <view class="admin-metric admin-metric-warning kpi-click" @click="onTab('teacher_pay_pending')">
          <text class="admin-metric-label">教师课酬待补打</text>
          <text class="admin-metric-value">{{ kpi.teacher_pay_pending || 0 }}</text>
        </view>
        <view class="admin-metric admin-metric-danger kpi-click" @click="onTab('rejected')">
          <text class="admin-metric-label">已驳回</text>
          <text class="admin-metric-value">{{ kpi.rejected }}</text>
        </view>
      </view>

      <view class="admin-filter-bar">
        <text class="admin-filter-label">筛选：</text>
        <view
          v-for="t in tabs"
          :key="t.value"
          class="admin-tab-pill"
          :class="{ active: statusFilter === t.value }"
          @click="onTab(t.value)"
        >
          <text>{{ t.label }}</text>
        </view>
      </view>

      <view v-if="loading" class="admin-card">
        <view class="admin-empty">加载中...</view>
      </view>
      <view v-else-if="!list.length" class="admin-card">
        <view class="admin-empty">暂无退款申请</view>
      </view>
      <view v-else class="card-list">
        <view v-for="item in list" :key="item._id" class="refund-card admin-card">
          <view class="card-top">
            <view class="title-row">
              <text class="refund-amount">¥{{ formatAmount(item.amount) }}</text>
              <text class="status-badge" :class="statusClass(item.status)">{{ statusText(item.status) }}</text>
              <text
                v-if="item.teacher_review_status"
                class="teacher-badge"
                :class="teacherReviewClass(item.teacher_review_status)"
              >
                教师：{{ teacherReviewText(item.teacher_review_status) }}
              </text>
              <text
                v-if="Number(item.teacher_income || 0) > 0"
                class="teacher-badge"
                :class="teacherPayBadgeClass(item)"
              >
                课酬：{{ teacherPayText(item) }}
              </text>
            </view>
            <text class="refund-id admin-text-muted">退款单 {{ item._id }}</text>
          </view>

          <view class="meta-grid">
            <view class="meta-item">
              <text class="meta-label">订单号</text>
              <text class="meta-val">{{ item.order_no || '—' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">退款类型</text>
              <text class="meta-val">{{ item.refund_type === 'refund_cancel' ? '退款并取消' : '仅退款' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">家长</text>
              <text class="meta-val">{{ item.parent_name || '—' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">教师</text>
              <text class="meta-val">{{ item.teacher_name || '—' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">预约号</text>
              <text class="meta-val">{{ item.appointment_no || item.appointment_id || '—' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">申请时间</text>
              <text class="meta-val">{{ formatTime(item.create_time) }}</text>
            </view>
            <view v-if="Number(item.teacher_income || 0) > 0" class="meta-item">
              <text class="meta-label">教师课酬</text>
              <text class="meta-val">¥{{ formatAmount(item.teacher_income) }}</text>
            </view>
            <view v-if="item.teacher_pay_fail_reason" class="meta-item meta-item-full">
              <text class="meta-label">打款失败原因</text>
              <text class="meta-val text-danger">{{ item.teacher_pay_fail_reason }}</text>
            </view>
          </view>

          <view v-if="item.reason || item.description" class="desc-block">
            <text class="desc-label">退款原因</text>
            <text class="desc-text">{{ item.reason || item.description }}</text>
          </view>

          <view class="card-foot">
            <view class="foot-left">
              <text class="admin-text-muted">{{ reviewHint(item) }}</text>
            </view>
            <view class="admin-btn-group">
              <button
                v-if="canReview(item)"
                class="uni-button"
                size="mini"
                type="primary"
                @click="goReview(item)"
              >审核退款</button>
              <button
                v-else-if="isPending(item)"
                class="uni-button"
                size="mini"
                type="default"
                @click="goReview(item)"
              >查看进度</button>
              <button
                v-if="canRepairTeacherPay(item)"
                class="uni-button"
                size="mini"
                type="warn"
                :disabled="repairingId === item._id"
                @click="repairTeacherPay(item)"
              >{{ repairingId === item._id ? '打款中...' : '补打教师课酬' }}</button>
              <button class="uni-button" size="mini" type="default" @click="goOrderDetail(item)">订单详情</button>
              <button class="uni-button" size="mini" type="default" @click="goChat(item)">聊天记录</button>
              <button
                v-if="item.appointment_id"
                class="uni-button"
                size="mini"
                type="default"
                @click="goAppointment(item.appointment_id)"
              >预约详情</button>
            </view>
          </view>
        </view>
      </view>

      <view class="uni-pagination-box pagination-wrap">
        <uni-pagination show-icon :page-size="pageSize" v-model="page" :total="total" @change="onPage" />
      </view>
    </view>

    <!-- #ifndef H5 -->
    <fix-window />
    <!-- #endif -->
  </view>
</template>

<script>
import { requireAuditAccess } from '@/js_sdk/utils/requireAuditAccess.js'
import { PERMISSION } from '@/js_sdk/utils/adminAccess.js'

export default {
  data() {
    return {
      list: [],
      page: 1,
      pageSize: 20,
      total: 0,
      loading: false,
      repairingId: '',
      keyword: '',
      statusFilter: 'pending',
      kpi: {
        total: 0,
        pending: 0,
        processing: 0,
        success: 0,
        rejected: 0,
        waiting_teacher: 0,
        actionable: 0,
        teacher_pay_pending: 0
      },
      tabs: [
        { label: '待审核', value: 'pending' },
        { label: '待平台审核', value: 'actionable' },
        { label: '待教师处理', value: 'waiting_teacher' },
        { label: '处理中', value: 'processing' },
        { label: '已成功', value: 'success' },
        { label: '教师课酬待补打', value: 'teacher_pay_pending' },
        { label: '已驳回', value: 'rejected' },
        { label: '全部', value: 'all' }
      ]
    }
  },
  onLoad(options) {
    if (!requireAuditAccess(this, PERMISSION.AUDIT_REFUND)) return
    if (options.status) {
      this.statusFilter = options.status
    }
    this.refresh()
  },
  methods: {
    async refresh() {
      await Promise.all([this.loadKpi(), this.load()])
    },
    async loadKpi() {
      try {
        const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
        const res = await paymentRefund.adminKpi({ isAdmin: true })
        if (res.code === 0 && res.data) {
          this.kpi = { ...this.kpi, ...res.data }
        }
      } catch (e) {
        console.error('[refunds/list] loadKpi', e)
      }
    },
    async load() {
      this.loading = true
      try {
        const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
        const res = await paymentRefund.adminList({
          isAdmin: true,
          status: this.statusFilter,
          page: this.page,
          pageSize: this.pageSize,
          keyword: this.keyword
        })
        if (res.code !== 0) {
          throw new Error(res.message || '加载失败')
        }
        this.list = res.data.list || []
        this.total = res.data.total || 0
      } catch (e) {
        console.error('[refunds/list] load', e)
        uni.showToast({ title: e.message || '加载失败', icon: 'none' })
        this.list = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    onTab(value) {
      this.statusFilter = value
      this.page = 1
      this.load()
    },
    onSearch() {
      this.page = 1
      this.load()
    },
    onPage(e) {
      this.page = e.current
      this.load()
    },
    goReview(item) {
      if (!item.appointment_id) {
        uni.showToast({ title: '缺少预约ID', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: `/pages/appointments/refund-review?appointment_id=${item.appointment_id}`,
        events: {
          refreshData: () => {
            this.refresh()
          }
        }
      })
    },
    goOrderDetail(item) {
      if (!item.order_id) {
        uni.showToast({ title: '缺少订单ID', icon: 'none' })
        return
      }
      uni.navigateTo({
        url: `/pages/payment-orders/detail?id=${item.order_id}`
      })
    },
    goChat(item) {
      const query = []
      if (item.appointment_id) query.push(`appointment_id=${item.appointment_id}`)
      if (item.conversation_id) query.push(`conversation_id=${item.conversation_id}`)
      if (item.teacher_id) query.push(`teacher_id=${item.teacher_id}`)
      if (item.payer_id) query.push(`parent_id=${item.payer_id}`)
      if (!query.length) {
        uni.showToast({ title: '未找到关联聊天', icon: 'none' })
        return
      }
      uni.navigateTo({ url: `/pages/chat-conversations/messages?${query.join('&')}` })
    },
    goAppointment(appointmentId) {
      uni.navigateTo({
        url: `/pages/appointments/detail?id=${appointmentId}`
      })
    },
    isPending(item) {
      return ['pending', 'processing'].includes(item.status)
    },
    canReview(item) {
      // 待审核/处理中均可由平台直接审核（含历史上「待教师处理」的单据）
      return this.isPending(item)
    },
    reviewHint(item) {
      if (this.canReview(item)) {
        if (item.teacher_review_status === 'pending') return '可平台直接审核（未等教师）'
        return '平台可进行审核'
      }
      if (item.status === 'success' || item.status === 'completed') {
        if (this.canRepairTeacherPay(item)) return '家长已退款，教师课酬待补打'
        return '退款已完成'
      }
      if (item.status === 'rejected') return '退款已驳回'
      return ''
    },
    canRepairTeacherPay(item) {
      if (!item) return false
      if (item.need_teacher_repair === true) return true
      if (!['success', 'completed'].includes(item.status)) return false
      const teacherIncome = Number(item.teacher_income || 0)
      if (teacherIncome <= 0 && item.course_type !== 'trial' && item.refund_type !== 'refund_cancel') {
        return false
      }
      if (item.teacher_paid_wechat === true) return false
      if (item.teacher_settled === true) {
        const st = item.teacher_pay_status || ''
        if (['ok', 'success', 'completed', 'wait_confirm', 'pending'].includes(st)) return false
      }
      if (['ok', 'success', 'completed', 'wait_confirm', 'pending'].includes(item.teacher_pay_status)) {
        return false
      }
      return teacherIncome > 0 || item.course_type === 'trial' || item.refund_type === 'refund_cancel'
    },
    teacherPayText(item) {
      if (this.canRepairTeacherPay(item)) return '待补打'
      const st = item.teacher_pay_status || ''
      if (st === 'wait_confirm') return '待教师确认'
      if (st === 'pending') return '处理中'
      if (item.teacher_settled || item.teacher_paid_wechat || ['ok', 'success', 'completed'].includes(st)) {
        return '已打款'
      }
      return st || '未知'
    },
    teacherPayBadgeClass(item) {
      if (this.canRepairTeacherPay(item)) return 'teacher-pay-pending'
      if ((item.teacher_pay_status || '') === 'wait_confirm') return 'teacher-pending'
      return 'teacher-approved'
    },
    async repairTeacherPay(item) {
      if (!item || this.repairingId) return
      const amountText = Number(item.teacher_income || 0) > 0
        ? `¥${this.formatAmount(item.teacher_income)}`
        : '教师 70% 课酬'
      const ok = await new Promise((resolve) => {
        uni.showModal({
          title: '补打教师课酬',
          content: `将向教师微信零钱发起转账（${amountText}）。家长退款已成功、教师未到账时使用。确认继续？`,
          success: (r) => resolve(!!r.confirm)
        })
      })
      if (!ok) return
      this.repairingId = item._id
      try {
        const refundObj = uniCloud.importObject('payment-refund', { customUI: true })
        const res = await refundObj.repairTeacherPay({
          order_id: item.order_id || '',
          appointment_id: item.appointment_id || '',
          isAdmin: true
        })
        uni.showModal({
          title: res.code === 0 ? '处理结果' : '补打失败',
          content: res.message || (res.code === 0 ? '已处理' : '请查看云函数日志'),
          showCancel: false
        })
        if (res.code === 0) this.refresh()
      } catch (e) {
        uni.showModal({
          title: '补打失败',
          content: e.message || '网络异常',
          showCancel: false
        })
      } finally {
        this.repairingId = ''
      }
    },
    formatAmount(val) {
      return Number(val || 0).toFixed(2)
    },
    formatTime(timestamp) {
      if (!timestamp) return '—'
      const date = new Date(timestamp)
      const pad = n => String(n).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    },
    statusText(status) {
      const map = {
        pending: '待审核',
        processing: '处理中',
        success: '退款成功',
        rejected: '已驳回',
        approved: '已通过',
        completed: '已完成'
      }
      return map[status] || status || '—'
    },
    statusClass(status) {
      const map = {
        pending: 'badge-pending',
        processing: 'badge-processing',
        success: 'badge-success',
        rejected: 'badge-rejected',
        approved: 'badge-success',
        completed: 'badge-success'
      }
      return map[status] || ''
    },
    teacherReviewText(status) {
      const map = {
        pending: '待处理',
        approved: '已同意',
        rejected: '已拒绝'
      }
      return map[status] || status
    },
    teacherReviewClass(status) {
      const map = {
        pending: 'teacher-pending',
        approved: 'teacher-approved',
        rejected: 'teacher-rejected'
      }
      return map[status] || ''
    }
  }
}
</script>

<style scoped>
.search-input {
  width: 220px;
  height: 30px;
  padding: 0 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 13px;
  margin-right: 8px;
}

.kpi-click {
  cursor: pointer;
}

.card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.refund-card {
  padding: 16px;
}

.card-top {
  margin-bottom: 12px;
}

.title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.refund-amount {
  font-size: 20px;
  font-weight: 700;
  color: #f56c6c;
}

.refund-id {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  word-break: break-all;
}

.status-badge,
.teacher-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
}

.badge-pending {
  background: #fdf6ec;
  color: #e6a23c;
}

.badge-processing {
  background: #ecf5ff;
  color: #409eff;
}

.badge-success {
  background: #f0f9eb;
  color: #67c23a;
}

.badge-rejected {
  background: #fef0f0;
  color: #f56c6c;
}

.teacher-pending {
  background: #fff7ed;
  color: #ea580c;
}

.teacher-approved {
  background: #f0f9eb;
  color: #67c23a;
}

.teacher-pay-pending {
  background: #fef0f0;
  color: #f56c6c;
  font-weight: 600;
}

.meta-item-full {
  grid-column: 1 / -1;
}

.text-danger {
  color: #f56c6c;
}

.teacher-rejected {
  background: #fef0f0;
  color: #f56c6c;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px 16px;
  margin-bottom: 12px;
}

@media (min-width: 900px) {
  .meta-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.meta-label {
  display: block;
  font-size: 11px;
  color: #999;
  margin-bottom: 4px;
}

.meta-val {
  font-size: 13px;
  color: #333;
  word-break: break-all;
}

.desc-block {
  margin-bottom: 10px;
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
}

.desc-label {
  display: block;
  font-size: 11px;
  color: #999;
  margin-bottom: 4px;
}

.desc-text {
  font-size: 13px;
  color: #555;
  line-height: 1.5;
}

.card-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.foot-left {
  flex: 1;
  min-width: 160px;
}

.pagination-wrap {
  margin-top: 16px;
}
</style>
