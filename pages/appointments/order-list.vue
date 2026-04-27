<template>
  <view class="uni-container">
    <view v-if="loading" class="uni-loading">
      <text>加载中...</text>
    </view>
    <view v-else-if="orders.length === 0" class="uni-empty">
      <text>该预约暂无订单</text>
    </view>
    <view v-else>
      <view class="order-list">
        <uni-card v-for="(order, index) in orders" :key="index" :title="`订单号：${order.order_no}`" :is-shadow="true" is-full class="order-card">
          <view class="card-content">
            <!-- 订单基本信息 -->
            <view class="info-section">
              <view class="info-row">
                <text class="info-label">订单ID：</text>
                <text class="info-value">{{ order._id }}</text>
              </view>
              <view class="info-row">
                <text class="info-label">订单类型：</text>
                <text class="info-value">{{ getOrderTypeText(order.order_type) }}</text>
              </view>
              <view class="info-row">
                <text class="info-label">订单金额：</text>
                <text class="info-value amount">¥{{ Number(order.amount || order.total_amount || 0).toFixed(2) }}</text>
              </view>
              <view class="info-row">
                <text class="info-label">订单状态：</text>
                <text class="info-value" :class="getOrderStatusClass(order.status)">{{ getOrderStatusText(order.status) }}</text>
              </view>
              <view class="info-row" v-if="order.out_trade_no">
                <text class="info-label">支付单号：</text>
                <text class="info-value">{{ order.out_trade_no }}</text>
              </view>
              <view class="info-row" v-if="order.payment_time">
                <text class="info-label">支付时间：</text>
                <text class="info-value">{{ formatTime(order.payment_time) }}</text>
              </view>
              <view class="info-row" v-if="order.transaction_id">
                <text class="info-label">交易号：</text>
                <text class="info-value">{{ order.transaction_id }}</text>
              </view>
              <view class="info-row" v-if="order.channel">
                <text class="info-label">支付渠道：</text>
                <text class="info-value">{{ order.channel === 'wxpay' ? '微信支付' : order.channel }}</text>
              </view>
              <view class="info-row" v-if="order.refund_amount">
                <text class="info-label">退款金额：</text>
                <text class="info-value">¥{{ Number(order.refund_amount).toFixed(2) }}</text>
              </view>
              <view class="info-row" v-if="order.refund_reason">
                <text class="info-label">退款原因：</text>
                <text class="info-value">{{ order.refund_reason }}</text>
              </view>
              <view class="info-row" v-if="order.create_time">
                <text class="info-label">创建时间：</text>
                <text class="info-value">{{ formatTime(order.create_time) }}</text>
              </view>
            </view>

            <!-- 支付人信息 -->
            <view class="payer-section" v-if="order.payer_id">
              <view class="info-row">
                <text class="info-label">支付人ID：</text>
                <text class="info-value">{{ order.payer_id }}</text>
              </view>
            </view>
          </view>
        </uni-card>
      </view>
    </view>
  </view>
</template>

<script>
  const db = uniCloud.database()

  export default {
    data() {
      return {
        appointmentId: '',
        orders: [],
        loading: true
      }
    },
    onLoad(options) {
      if (options.appointment_id) {
        this.appointmentId = options.appointment_id
        this.loadOrders()
      } else {
        uni.showToast({
          title: '缺少预约ID',
          icon: 'none'
        })
        setTimeout(() => {
          uni.navigateBack()
        }, 1500)
      }
    },
    methods: {
      async loadOrders() {
        try {
          this.loading = true
          const orderRes = await db.collection('payment-orders')
            .where({
              appointment_id: this.appointmentId
            })
            .orderBy('create_time', 'desc')
            .get()
          
          if (orderRes.data) {
            this.orders = orderRes.data
          }
        } catch (error) {
          console.error('加载订单失败:', error)
          uni.showToast({
            title: '加载失败',
            icon: 'none'
          })
        } finally {
          this.loading = false
        }
      },
      formatTime(timestamp) {
        if (!timestamp) return '-'
        const date = new Date(timestamp)
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
      },
      getOrderTypeText(type) {
        const typeMap = {
          'course_fee': '课程费',
          'deposit': '信息费',
          'trial': '试课',
          'regular': '正式课程',
          'teacher_deposit': '教师保证金（旧）'
        }
        return typeMap[type] || type
      },
      getOrderStatusText(status) {
        const statusMap = {
          'pending': '待支付',
          'unpaid': '未支付',
          'paid': '已支付',
          'success': '支付成功',
          'refunding': '退款中',
          'refunded': '已退款',
          'settled': '已结算',
          'cancelled': '已取消'
        }
        return statusMap[status] || status
      },
      getOrderStatusClass(status) {
        const classMap = {
          'pending': 'status-pending',
          'unpaid': 'status-pending',
          'paid': 'status-success',
          'success': 'status-success',
          'refunding': 'status-warning',
          'refunded': 'status-muted',
          'settled': 'status-info',
          'cancelled': 'status-muted'
        }
        return classMap[status] || ''
      }
    }
  }
</script>

<style scoped>
  .uni-container {
    padding: 20rpx;
    background-color: #f5f5f5;
    min-height: 100vh;
  }

  .uni-loading,
  .uni-empty {
    text-align: center;
    padding: 100rpx 0;
    color: #999;
  }

  .order-list {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  .order-card {
    margin-bottom: 0;
  }

  .card-content {
    padding: 10rpx 0;
  }

  .info-section {
    margin-bottom: 20rpx;
  }

  .info-row {
    display: flex;
    align-items: center;
    margin-bottom: 12rpx;
    line-height: 1.6;
  }

  .info-label {
    min-width: 160rpx;
    color: #666;
    font-size: 28rpx;
  }

  .info-value {
    flex: 1;
    color: #333;
    font-size: 28rpx;
    word-break: break-all;
  }

  .info-value.amount {
    color: #f56c6c;
    font-weight: bold;
    font-size: 32rpx;
  }

  .payer-section {
    margin-top: 20rpx;
    padding-top: 20rpx;
    border-top: 1px solid #eee;
  }

  .status-pending {
    color: #e6a23c;
    font-weight: bold;
  }

  .status-warning {
    color: #e6a23c;
    font-weight: bold;
  }

  .status-success {
    color: #67c23a;
    font-weight: bold;
  }

  .status-info {
    color: #409eff;
    font-weight: bold;
  }

  .status-muted {
    color: #909399;
    font-weight: bold;
  }
</style>
