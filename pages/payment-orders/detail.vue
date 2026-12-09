<template>
  <view class="uni-container">
    <view v-if="loading" class="center-state">加载中...</view>
    <view v-else-if="!order" class="center-state">未找到订单</view>
    <view v-else>
      <view class="quick-links">
        <button
          v-if="order.appointment_id"
          class="uni-button link-btn"
          size="mini"
          type="default"
          @click="goAppointment"
        >预约详情</button>
        <button
          v-if="conversationId"
          class="uni-button link-btn"
          size="mini"
          type="default"
          @click="goChat"
        >聊天记录</button>
        <button
          v-if="refundAppointmentId"
          class="uni-button link-btn"
          size="mini"
          type="warn"
          @click="goRefundReview"
        >退款审核</button>
      </view>

      <uni-card title="订单信息" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">订单ID：</text>
          <text class="value">{{ order._id }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单号：</text>
          <text class="value">{{ order.order_no || '—' }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单类型：</text>
          <text class="value">{{ getOrderTypeText(order.order_type) }}</text>
        </view>
        <view class="info-item">
          <text class="label">实付金额：</text>
          <text class="value amount">¥{{ formatAmount(order.amount || order.total_amount) }}</text>
        </view>
        <view class="info-item" v-if="order.original_amount || order.total_amount">
          <text class="label">订单原价：</text>
          <text class="value">¥{{ formatAmount(order.original_amount || order.total_amount || order.amount) }}</text>
        </view>
        <view class="info-item" v-if="Number(order.discount_amount || 0) > 0">
          <text class="label">优惠抵扣：</text>
          <text class="value discount">-¥{{ formatAmount(order.discount_amount) }}</text>
        </view>
        <view class="info-item" v-if="order.user_coupon_id">
          <text class="label">优惠券记录：</text>
          <text class="value">{{ order.user_coupon_id }}</text>
        </view>
        <view class="info-item" v-if="order.coupon_id">
          <text class="label">优惠券模板：</text>
          <text class="value">{{ order.coupon_name || order.coupon_id }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单状态：</text>
          <text class="value" :class="getOrderStatusClass(order.status)">{{ getOrderStatusText(order.status) }}</text>
        </view>
        <view class="info-item" v-if="order.out_trade_no">
          <text class="label">支付单号：</text>
          <text class="value">{{ order.out_trade_no }}</text>
        </view>
        <view class="info-item" v-if="order.transaction_id">
          <text class="label">交易号：</text>
          <text class="value">{{ order.transaction_id }}</text>
        </view>
        <view class="info-item" v-if="order.channel">
          <text class="label">支付渠道：</text>
          <text class="value">{{ order.channel === 'wxpay' ? '微信支付' : order.channel }}</text>
        </view>
        <view class="info-item" v-if="order.payment_time">
          <text class="label">支付时间：</text>
          <text class="value">{{ formatTime(order.payment_time) }}</text>
        </view>
        <view class="info-item" v-if="order.create_time">
          <text class="label">创建时间：</text>
          <text class="value">{{ formatTime(order.create_time) }}</text>
        </view>
        <view class="info-item" v-if="order.refund_amount">
          <text class="label">已退金额：</text>
          <text class="value amount">¥{{ formatAmount(order.refund_amount) }}</text>
        </view>
        <view class="info-item" v-if="order.refund_time">
          <text class="label">退款时间：</text>
          <text class="value">{{ formatTime(order.refund_time) }}</text>
        </view>
        <view class="info-item" v-if="order.refund_reason">
          <text class="label">退款原因：</text>
          <text class="value">{{ order.refund_reason }}</text>
        </view>
      </uni-card>

      <uni-card title="关联信息" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">预约ID：</text>
          <text class="value">{{ order.appointment_id || '—' }}</text>
        </view>
        <view class="info-item" v-if="order.appointment && order.appointment.appointment_no">
          <text class="label">预约号：</text>
          <text class="value">{{ order.appointment.appointment_no }}</text>
        </view>
        <view class="info-item" v-if="order.appointment && order.appointment.status">
          <text class="label">预约状态：</text>
          <text class="value">{{ order.appointment.status }}</text>
        </view>
        <view class="info-item">
          <text class="label">家长：</text>
          <text class="value">{{ order.parent_name || order.payer_name || order.parent_id || '—' }}</text>
        </view>
        <view class="info-item">
          <text class="label">教师：</text>
          <text class="value">{{ order.teacher_name || order.teacher_id || '—' }}</text>
        </view>
        <view class="info-item" v-if="order.platform_fee != null">
          <text class="label">平台手续费：</text>
          <text class="value">¥{{ formatAmount(order.platform_fee) }}</text>
        </view>
        <view class="info-item" v-if="order.teacher_income != null">
          <text class="label">教师收入：</text>
          <text class="value">¥{{ formatAmount(order.teacher_income) }}</text>
        </view>
      </uni-card>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      orderId: '',
      order: null,
      loading: true
    }
  },
  computed: {
    conversationId() {
      return this.order && this.order.appointment && this.order.appointment.conversation_id
        ? this.order.appointment.conversation_id
        : ''
    },
    refundAppointmentId() {
      return this.order && this.order.appointment_id ? this.order.appointment_id : ''
    }
  },
  onLoad(options) {
    if (options.id) {
      this.orderId = options.id
      this.loadOrder()
    } else {
      uni.showToast({ title: '缺少订单ID', icon: 'none' })
      setTimeout(() => uni.navigateBack(), 1500)
    }
  },
  methods: {
    async loadOrder() {
      this.loading = true
      try {
        const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
        const res = await paymentRefund.getOrderDetail({
          order_id: this.orderId,
          isAdmin: true
        })
        if (res.code !== 0 || !res.data) {
          throw new Error(res.message || '加载失败')
        }
        this.order = res.data
        await this.loadCouponName()
      } catch (e) {
        console.error('[payment-orders/detail]', e)
        uni.showToast({ title: e.message || '加载失败', icon: 'none' })
        this.order = null
      } finally {
        this.loading = false
      }
    },
    async loadCouponName() {
      if (!this.order || !this.order.coupon_id) return
      try {
        const db = uniCloud.database()
        const res = await db.collection('coupons')
          .doc(this.order.coupon_id)
          .field('name')
          .get()
        const data = res.result && res.result.data && res.result.data[0]
        if (data && data.name) {
          this.$set(this.order, 'coupon_name', data.name)
        }
      } catch (e) {
        console.warn('[payment-orders/detail] 查询优惠券名称失败:', e)
      }
    },
    goAppointment() {
      if (!this.order.appointment_id) return
      uni.navigateTo({ url: `/pages/appointments/detail?id=${this.order.appointment_id}` })
    },
    goChat() {
      const query = []
      if (this.order && this.order.appointment_id) query.push(`appointment_id=${this.order.appointment_id}`)
      if (this.conversationId) query.push(`conversation_id=${this.conversationId}`)
      if (this.order && this.order.teacher_id) query.push(`teacher_id=${this.order.teacher_id}`)
      if (this.order && this.order.parent_id) query.push(`parent_id=${this.order.parent_id}`)
      if (!query.length) {
        uni.showToast({ title: '未找到关联聊天', icon: 'none' })
        return
      }
      uni.navigateTo({ url: `/pages/chat-conversations/messages?${query.join('&')}` })
    },
    goRefundReview() {
      if (!this.refundAppointmentId) return
      uni.navigateTo({ url: `/pages/appointments/refund-review?appointment_id=${this.refundAppointmentId}` })
    },
    formatAmount(val) {
      return Number(val || 0).toFixed(2)
    },
    formatTime(timestamp) {
      if (!timestamp) return '—'
      const date = new Date(timestamp)
      const pad = n => String(n).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    },
    getOrderTypeText(type) {
      const map = {
        course_fee: '课程费',
        deposit: '教师信息费',
        trial: '试课',
        regular: '正式课程',
        teacher_deposit: '教师保证金'
      }
      return map[type] || type || '—'
    },
    getOrderStatusText(status) {
      const map = {
        pending: '待支付',
        paid: '已支付',
        refunded: '已退款',
        refunding: '退款中',
        cancelled: '已取消',
        failed: '支付失败'
      }
      return map[status] || status || '—'
    },
    getOrderStatusClass(status) {
      const map = {
        pending: 'status-pending',
        paid: 'status-success',
        refunded: 'status-warning',
        refunding: 'status-warning',
        cancelled: 'status-muted',
        failed: 'status-danger'
      }
      return map[status] || ''
    }
  }
}
</script>

<style scoped>
.uni-container {
  padding: 20px;
}

.center-state {
  text-align: center;
  padding: 80px 0;
  color: #999;
}

.quick-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.link-btn {
  margin: 0;
}

.info-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;
  line-height: 1.6;
}

.label {
  min-width: 100px;
  color: #666;
  font-size: 14px;
}

.value {
  flex: 1;
  color: #333;
  font-size: 14px;
  word-break: break-all;
}

.amount {
  color: #f56c6c;
  font-weight: 700;
}

.discount {
  color: #ff6b01;
  font-weight: 700;
}

.status-pending { color: #e6a23c; }
.status-success { color: #67c23a; }
.status-warning { color: #e6a23c; }
.status-muted { color: #909399; }
.status-danger { color: #f56c6c; }
</style>
