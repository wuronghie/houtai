<template>
  <view class="uni-container">
    <view v-if="loading" class="uni-loading">
      <text>加载中...</text>
    </view>
    <view v-else-if="!appointmentData" class="uni-empty">
      <text>未找到预约信息</text>
    </view>
    <view v-else>
      <!-- 预约基本信息 -->
      <uni-card title="预约基本信息" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">预约号：</text>
          <text class="value">{{ appointmentData.appointment_no || '-' }}</text>
        </view>
        <view class="info-item">
          <text class="label">预约ID：</text>
          <text class="value">{{ appointmentData._id }}</text>
        </view>
        <view class="info-item">
          <text class="label">预约类型：</text>
          <text class="value">{{ getTypeText(appointmentData.type || appointmentData.course_type) }}</text>
        </view>
        <view class="info-item">
          <text class="label">预约状态：</text>
          <text class="value" :class="getStatusClass(appointmentData.status)">{{ getStatusText(appointmentData.status) }}</text>
        </view>
        <view class="info-item" v-if="(appointmentData.type || appointmentData.course_type) === 'trial' || appointmentData.trial_result">
          <text class="label">试课结果：</text>
          <text class="value" :class="getTrialResultClass(appointmentData.trial_result)">{{ getTrialResultText(appointmentData.trial_result) }}</text>
        </view>
        <view class="info-item">
          <text class="label">评价/确认：</text>
          <text class="value" :class="appointmentData.has_review ? 'status-success' : 'status-muted'">
            {{ appointmentData.has_review ? '已评价/已确认' : '未评价/未确认' }}
          </text>
        </view>
        <view class="info-item" v-if="appointmentData.total_amount">
          <text class="label">课程金额：</text>
          <text class="value amount">¥{{ Number(appointmentData.total_amount).toFixed(2) }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.date">
          <text class="label">上课日期：</text>
          <text class="value">{{ appointmentData.date }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.start_time">
          <text class="label">上课时间：</text>
          <text class="value">{{ appointmentData.start_time }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.duration">
          <text class="label">课程时长：</text>
          <text class="value">{{ appointmentData.duration }} 小时</text>
        </view>
        <view class="info-item" v-if="appointmentData.lesson_mode">
          <text class="label">授课方式：</text>
          <text class="value">{{ appointmentData.lesson_mode === 'online' ? '线上' : '线下' }}</text>
        </view>
      </uni-card>

      <!-- 支付状态 -->
      <uni-card title="支付状态" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">课程费支付：</text>
          <text class="value" :class="appointmentData.parent_paid ? 'status-success' : 'status-pending'">
            {{ appointmentData.parent_paid ? '✓ 已支付' : '✗ 未支付' }}
          </text>
        </view>
        <view class="info-item" v-if="appointmentData.parent_payment_time">
          <text class="label">课程费支付时间：</text>
          <text class="value">{{ formatTime(appointmentData.parent_payment_time) }}</text>
        </view>
        <view class="info-item">
          <text class="label">信息费支付：</text>
          <text class="value" :class="appointmentData.deposit_paid ? 'status-success' : 'status-pending'">
            {{ appointmentData.deposit_paid ? '✓ 已支付' : '✗ 未支付' }}
          </text>
        </view>
        <view class="info-item" v-if="appointmentData.deposit_time">
          <text class="label">信息费支付时间：</text>
          <text class="value">{{ formatTime(appointmentData.deposit_time) }}</text>
        </view>
      </uni-card>

      <!-- 退款状态 -->
      <uni-card title="退款状态" :is-shadow="false" is-full v-if="appointmentData.refund_status">
        <view class="info-item">
          <text class="label">退款状态：</text>
          <text class="value" :class="getRefundStatusClass(appointmentData.refund_status)">
            {{ getRefundStatusText(appointmentData.refund_status) }}
          </text>
        </view>
      </uni-card>

      <!-- 用户信息 -->
      <uni-card title="用户信息" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">家长：</text>
          <text class="value">{{ appointmentData.parent_nickname || '-' }}</text>
          <text class="value muted">（ID：{{ appointmentData.parent_id || '-' }}）</text>
        </view>
        <view class="info-item">
          <text class="label">教师：</text>
          <text class="value">{{ appointmentData.teacher_nickname || '-' }}</text>
          <text class="value muted">（ID：{{ appointmentData.teacher_id || '-' }}）</text>
        </view>
        <view class="info-item" v-if="appointmentData.student_name">
          <text class="label">学生姓名：</text>
          <text class="value">{{ appointmentData.student_name }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.student_grade">
          <text class="label">学生年级：</text>
          <text class="value">{{ appointmentData.student_grade }}</text>
        </view>
      </uni-card>

      <!-- 时间信息 -->
      <uni-card title="时间信息" :is-shadow="false" is-full>
        <view class="info-item" v-if="appointmentData.create_time">
          <text class="label">创建时间：</text>
          <text class="value">{{ formatTime(appointmentData.create_time) }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.confirm_time">
          <text class="label">确认时间：</text>
          <text class="value">{{ formatTime(appointmentData.confirm_time) }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.update_time">
          <text class="label">更新时间：</text>
          <text class="value">{{ formatTime(appointmentData.update_time) }}</text>
        </view>
      </uni-card>

      <!-- 课堂打卡 -->
      <uni-card title="课堂打卡" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">上课打卡：</text>
          <text class="value" :class="appointmentData.class_started_at ? 'status-success' : 'status-pending'">
            {{ appointmentData.class_started_at ? '✓ ' + formatTime(appointmentData.class_started_at) : '✗ 未打卡' }}
          </text>
        </view>
        <view class="info-item" v-if="appointmentData.class_started_location">
          <text class="label">上课定位：</text>
          <text class="value">
            {{ formatLocationText(appointmentData.class_started_location) }}
          </text>
        </view>
        <view class="info-item">
          <text class="label">下课打卡：</text>
          <text class="value" :class="appointmentData.class_ended_at ? 'status-success' : 'status-pending'">
            {{ appointmentData.class_ended_at ? '✓ ' + formatTime(appointmentData.class_ended_at) : '✗ 未打卡' }}
          </text>
        </view>
        <view class="info-item" v-if="appointmentData.class_ended_location">
          <text class="label">下课定位：</text>
          <text class="value">
            {{ formatLocationText(appointmentData.class_ended_location) }}
          </text>
        </view>
      </uni-card>

      <!-- 操作按钮 -->
      <view class="action-section">
        <button @click="viewOrders" class="action-btn" size="default" type="primary">查看订单</button>
        <button v-if="appointmentData.refund_status === 'pending' || appointmentData.refund_status === 'processing'" 
                @click="navigateToRefundReview" 
                class="action-btn" 
                size="default" 
                type="warning">退款审核</button>
        <button @click="navigateToEdit" class="action-btn" size="default" type="default">修改</button>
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
        appointmentData: null,
        loading: true
      }
    },
    onLoad(options) {
      if (options.id) {
        this.appointmentId = options.id
        this.loadAppointmentData()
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
      async loadAppointmentData() {
        try {
          this.loading = true
          const appointmentRes = await db.collection('appointments')
            .doc(this.appointmentId)
            .get()
          const list = appointmentRes.result?.data || appointmentRes.data || []
          if (list.length > 0) {
            const apt = list[0]
            this.appointmentData = { ...apt, parent_nickname: '', teacher_nickname: '' }
            const ids = [apt.parent_id, apt.teacher_id].filter(Boolean)
            if (ids.length) {
              const userRes = await db.collection('uni-id-users').where({ _id: db.command.in(ids) }).field('_id,nickname,username').get()
              const users = userRes.result?.data || userRes.data || []
              users.forEach(u => {
                const name = u.nickname || u.username || ''
                if (u._id === apt.parent_id) this.appointmentData.parent_nickname = name || '家长'
                if (u._id === apt.teacher_id) this.appointmentData.teacher_nickname = name || '教师'
              })
            }
          } else {
            uni.showToast({ title: '未找到预约信息', icon: 'none' })
          }
        } catch (error) {
          console.error('加载预约信息失败:', error)
          uni.showToast({ title: '加载失败', icon: 'none' })
        } finally {
          this.loading = false
        }
      },
      viewOrders() {
        uni.navigateTo({
          url: `./order-list?appointment_id=${this.appointmentId}`
        })
      },
      navigateToRefundReview() {
        uni.navigateTo({
          url: `./refund-review?appointment_id=${this.appointmentId}`
        })
      },
      navigateToEdit() {
        uni.navigateTo({
          url: `./edit?id=${this.appointmentId}`
        })
      },
      formatTime(timestamp) {
        if (!timestamp) return '-'
        const date = new Date(timestamp)
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
      },
      formatLocationText(location) {
        if (!location) return '-'
        return location.address || '-'
      },
      getTypeText(type) {
        const typeMap = {
          'trial': '试课',
          'regular': '正式课程'
        }
        return typeMap[type] || type
      },
      getStatusText(status) {
        const statusMap = {
          'contact_request': '联系请求',
          'trial_invited': '试课邀请',
          'pending_payment': '待支付',
          'pending_confirm': '待确认',
          'confirmed': '已确认',
          'in_progress': '进行中',
          'completed': '已完成',
          'rejected': '已拒绝',
          'cancelled': '已取消',
          'refunding': '退款中',
          'refunded': '已退款'
        }
        return statusMap[status] || status
      },
      getStatusClass(status) {
        const classMap = {
          'pending_payment': 'status-pending',
          'trial_invited': 'status-info',
          'pending_confirm': 'status-warning',
          'confirmed': 'status-success',
          'in_progress': 'status-info',
          'completed': 'status-success',
          'rejected': 'status-danger',
          'cancelled': 'status-muted',
          'refunding': 'status-warning',
          'refunded': 'status-muted'
        }
        return classMap[status] || ''
      },
      getTrialResultText(result) {
        if (!result) return '未确认'
        if (typeof result === 'string') {
          if (result === 'success') return '试课成功'
          if (result === 'fail' || result === 'failed') return '试课不满意'
        }
        if (typeof result === 'object') {
          if (result.is_satisfied === true) return '试课成功'
          if (result.is_satisfied === false) return '试课不满意'
        }
        return '未确认'
      },
      getTrialResultClass(result) {
        const text = this.getTrialResultText(result)
        if (text === '试课成功') return 'status-success'
        if (text === '试课不满意') return 'status-warning'
        return 'status-muted'
      },
      getRefundStatusText(status) {
        const statusMap = {
          'pending': '待审核',
          'processing': '处理中',
          'success': '退款成功',
          'rejected': '已驳回'
        }
        return statusMap[status] || status
      },
      getRefundStatusClass(status) {
        const classMap = {
          'pending': 'status-pending',
          'processing': 'status-warning',
          'success': 'status-success',
          'rejected': 'status-danger'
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

  .info-item {
    display: flex;
    margin-bottom: 20rpx;
    line-height: 1.6;
  }

  .info-item .label {
    min-width: 180rpx;
    color: #666;
    font-weight: 500;
  }

  .info-item .value {
    flex: 1;
    color: #333;
  }

  .info-item .value.muted {
    font-size: 12px;
    color: #909399;
    margin-left: 6px;
  }

  .info-item .value.amount {
    color: #f56c6c;
    font-size: 32rpx;
    font-weight: bold;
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

  .status-danger {
    color: #f56c6c;
    font-weight: bold;
  }

  .status-muted {
    color: #909399;
    font-weight: bold;
  }

  .action-section {
    display: flex;
    gap: 20rpx;
    margin-top: 30rpx;
    padding: 20rpx;
    background-color: #fff;
    border-radius: 8rpx;
  }

  .action-btn {
    flex: 1;
  }
</style>
