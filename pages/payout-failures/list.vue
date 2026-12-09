<template>
  <view class="fix-top-window">
    <view class="admin-page-header">
      <view class="admin-page-title-group">
        <text class="admin-page-title">打款失败</text>
        <text class="admin-page-sub">微信转账失败的教师课酬，处理后首页提示会消失</text>
      </view>
      <view class="admin-page-actions">
        <button class="uni-button" size="mini" type="default" @click="gotoRefundPending">退款课酬待补打</button>
        <button class="uni-button" size="mini" type="default" @click="load">刷新</button>
      </view>
    </view>

    <view class="admin-page">
      <view v-if="loading" class="admin-card">
        <view class="admin-empty">加载中...</view>
      </view>
      <view v-else-if="!list.length" class="admin-card">
        <view class="admin-empty">暂无未处理的打款失败记录</view>
      </view>
      <view v-else class="card-list">
        <view v-for="item in list" :key="item._id" class="fail-card admin-card">
          <view class="card-top">
            <text class="fail-amount">¥{{ formatAmount(remainAmount(item)) }}</text>
            <text v-if="Number(item.paid_amount) > 0" class="status-badge">部分到账 ¥{{ formatAmount(item.paid_amount) }}</text>
            <text class="status-badge">打款失败</text>
          </view>
          <view class="meta-grid">
            <view class="meta-item">
              <text class="meta-label">教师</text>
              <text class="meta-val">{{ teacherNameMap[item.teacher_id] || '未匹配到教师档案' }}</text>
              <text class="meta-sub">{{ item.teacher_id || '—' }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">来源</text>
              <text class="meta-val">{{ sourceText(item.source) }}</text>
            </view>
            <view class="meta-item">
              <text class="meta-label">失败时间</text>
              <text class="meta-val">{{ formatTime(item.update_time || item.create_time) }}</text>
            </view>
            <view class="meta-item meta-item-full">
              <text class="meta-label">失败原因</text>
              <text class="meta-val text-danger">{{ item.fail_reason || '未知原因' }}</text>
            </view>
          </view>
          <view class="card-foot">
            <button
              v-if="item.appointment_id"
              class="uni-button"
              size="mini"
              type="default"
              @click="goAppointment(item)"
            >查看预约</button>
            <button
              class="uni-button"
              size="mini"
              type="primary"
              :disabled="retryingId === item._id"
              @click="retryPay(item)"
            >{{ retryingId === item._id ? '打款中...' : '重新打款' }}</button>
          </view>
        </view>
      </view>
      <view v-if="total > pageSize" class="pager">
        <uni-pagination
          show-icon
          :page-size="pageSize"
          :current="page"
          :total="total"
          @change="onPage"
        />
      </view>
    </view>
  </view>
</template>

<script>
import { requireAuditAccess } from '@/js_sdk/utils/requireAuditAccess.js'

const db = uniCloud.database()

export default {
  data() {
    return {
      list: [],
      teacherNameMap: {},
      page: 1,
      pageSize: 20,
      total: 0,
      loading: false,
      retryingId: ''
    }
  },
  onLoad() {
    if (!requireAuditAccess(this)) return
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        const dbCmd = db.command
        const where = dbCmd.and([
          { status: 'failed' },
          dbCmd.or([{ handled: false }, { handled: dbCmd.exists(false) }])
        ])
        const skip = (this.page - 1) * this.pageSize
        const [listRes, countRes] = await Promise.all([
          db.collection('teacher-withdraw-requests')
            .where(where)
            .orderBy('update_time', 'desc')
            .skip(skip)
            .limit(this.pageSize)
            .get(),
          db.collection('teacher-withdraw-requests').where(where).count()
        ])
        this.list = (listRes.result && listRes.result.data) || listRes.data || []
        this.total = (countRes.result && countRes.result.total) || countRes.total || 0
        await this.loadTeacherNames()
      } catch (e) {
        console.error('[payout-failures] load', e)
        uni.showToast({ title: e.message || '加载失败', icon: 'none' })
        this.list = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    async loadTeacherNames() {
      const ids = [...new Set(this.list.map((item) => item.teacher_id).filter(Boolean))]
      if (!ids.length) {
        this.teacherNameMap = {}
        return
      }
      try {
        const res = await db.collection('teacher-profiles')
          .where({ teacher_id: db.command.in(ids) })
          .field('teacher_id,display_name')
          .get()
        const rows = (res.result && res.result.data) || res.data || []
        const map = {}
        rows.forEach((p) => {
          map[p.teacher_id] = p.display_name || p.teacher_id
        })
        this.teacherNameMap = map
      } catch (e) {
        console.error('[payout-failures] names', e)
      }
    },
    onPage(e) {
      this.page = e.current
      this.load()
    },
    sourceText(source) {
      const map = {
        auto_settle: '课程自动结算',
        trial_refund_pay: '试课退款课酬',
        manual: '手动打款'
      }
      return map[source] || source || '—'
    },
    formatAmount(n) {
      return Number(n || 0).toFixed(2)
    },
    remainAmount(item) {
      // 部分到账的单据只补未到账的差额
      const total = Number(item && item.amount) || 0
      const paid = Number(item && item.paid_amount) || 0
      const remain = total - paid
      return remain > 0 ? remain : total
    },
    formatTime(ts) {
      if (!ts) return '—'
      const date = new Date(ts)
      const pad = (n) => String(n).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    },
    goAppointment(item) {
      if (!item.appointment_id) return
      uni.navigateTo({ url: `/pages/appointments/detail?id=${item.appointment_id}` })
    },
    gotoRefundPending() {
      uni.navigateTo({ url: '/pages/refunds/list?status=teacher_pay_pending' })
    },
    async retryPay(item) {
      if (!item || this.retryingId) return
      const amount = this.remainAmount(item)
      const ok = await new Promise((resolve) => {
        uni.showModal({
          title: '重新打款',
          content: `确认向教师重新打款 ¥${this.formatAmount(amount)}？${amount > 200 ? '\n将自动拆分为多笔转账，需教师逐笔确认收款。' : ''}`,
          success: (r) => resolve(!!r.confirm)
        })
      })
      if (!ok) return
      this.retryingId = item._id
      try {
        const walletObj = uniCloud.importObject('teacher-wallet', { customUI: true })
        const res = await walletObj.retryFailedPayout({ withdraw_id: item._id })
        uni.showModal({
          title: res.code === 0 ? '处理结果' : '重新打款失败',
          content: (res.data && res.data.fail_reason) || res.message || '请查看云函数日志',
          showCancel: false
        })
        if (res.code === 0) this.load()
      } catch (e) {
        uni.showModal({
          title: '重新打款失败',
          content: e.message || '网络异常',
          showCancel: false
        })
      } finally {
        this.retryingId = ''
      }
    }
  }
}
</script>

<style>
.card-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fail-card {
  padding: 16px;
}

.card-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.fail-amount {
  font-size: 20px;
  font-weight: 700;
  color: #f56c6c;
}

.status-badge {
  padding: 2px 8px;
  font-size: 12px;
  color: #c45656;
  background: #fef0f0;
  border-radius: 4px;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 16px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.meta-item-full {
  grid-column: 1 / -1;
}

.meta-label {
  font-size: 12px;
  color: #999;
}

.meta-val {
  font-size: 13px;
  color: #333;
  word-break: break-all;
}

.meta-sub {
  font-size: 11px;
  color: #bbb;
  word-break: break-all;
}

.text-danger {
  color: #f56c6c;
}

.card-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}

.pager {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
