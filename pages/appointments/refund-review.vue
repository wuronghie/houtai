<template>
  <view class="uni-container">
    <view v-if="loading" class="uni-loading">
      <text>加载中...</text>
    </view>
    <view v-else-if="!refundData" class="uni-empty">
      <text>未找到退款申请</text>
    </view>
    <view v-else>
      <!-- 调试信息 -->
      <view class="debug-info" style="padding: 20rpx; background: #f5f5f5; margin-bottom: 20rpx; font-size: 24rpx; color: #666; border-radius: 8rpx;">
        <text style="display: block; margin-bottom: 10rpx; font-weight: bold;">调试信息：</text>
        <text style="display: block;">退款状态: {{ refundData.status }}</text>
        <text style="display: block;">教师审核状态: {{ refundData.teacher_review_status || '无' }}</text>
        <text style="display: block;">教师: {{ teacherName || refundData.teacher_id || '无' }}</text>
        <text style="display: block; color: #f56c6c; font-weight: bold;">可审核: {{ canReview ? '是' : '否' }}</text>
      </view>
      
      <!-- 退款申请信息 -->
      <uni-card title="退款申请信息" :is-shadow="false" is-full>
        <view class="info-item">
          <text class="label">退款单号：</text>
          <text class="value">{{ refundData._id }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单号：</text>
          <text class="value">{{ refundData.order_no }}</text>
        </view>
        <view class="info-item">
          <text class="label">退款金额：</text>
          <text class="value amount">¥{{ Number(refundData.amount).toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">退款类型：</text>
          <text class="value">{{ refundData.refund_type === 'only_refund' ? '仅退款' : '退款并取消' }}</text>
        </view>
        <view class="info-item">
          <text class="label">退款原因：</text>
          <text class="value">{{ refundData.reason || '无' }}</text>
        </view>
        <view class="info-item" v-if="refundData.description">
          <text class="label">退款说明：</text>
          <text class="value">{{ refundData.description }}</text>
        </view>
        <view class="info-item">
          <text class="label">申请时间：</text>
          <text class="value">{{ formatTime(refundData.create_time) }}</text>
        </view>
        <view class="info-item">
          <text class="label">当前状态：</text>
          <text class="value" :class="getStatusClass(refundData.status)">{{ getStatusText(refundData.status) }}</text>
        </view>
        <view class="info-item" v-if="refundData.teacher_review_status">
          <text class="label">教师审核：</text>
          <text class="value" :class="getReviewStatusClass(refundData.teacher_review_status)">
            {{ getReviewStatusText(refundData.teacher_review_status) }}
          </text>
        </view>
        <view class="info-item" v-if="refundData.teacher_opinion">
          <text class="label">教师意见：</text>
          <text class="value">{{ refundData.teacher_opinion }}</text>
        </view>
        <view class="info-item" v-if="refundData.review_opinion">
          <text class="label">平台审核意见：</text>
          <text class="value">{{ refundData.review_opinion }}</text>
        </view>
        <view class="info-item" v-if="refundData.images && refundData.images.length > 0">
          <text class="label">凭证图片：</text>
          <view class="image-list">
            <image v-for="(img, idx) in refundData.images" :key="idx" :src="img" mode="aspectFill" class="refund-image" @click="previewImage(img, refundData.images)"></image>
          </view>
        </view>
      </uni-card>

      <!-- 关联预约信息 -->
      <uni-card title="关联预约信息" :is-shadow="false" is-full v-if="appointmentData">
        <view class="info-item">
          <text class="label">预约号：</text>
          <text class="value">{{ appointmentData.appointment_no || '-' }}</text>
        </view>
        <view class="info-item">
          <text class="label">预约类型：</text>
          <text class="value">{{ appointmentData.course_type === 'trial' ? '试课' : '正式课程' }}</text>
        </view>
        <view class="info-item">
          <text class="label">预约状态：</text>
          <text class="value" :class="getAppointmentStatusClass(appointmentData.status)">{{ getAppointmentStatusText(appointmentData.status) }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.total_amount">
          <text class="label">课程金额：</text>
          <text class="value amount">¥{{ Number(appointmentData.total_amount).toFixed(2) }}</text>
        </view>
        <view class="info-item" v-if="appointmentData.date">
          <text class="label">上课时间：</text>
          <text class="value">{{ appointmentData.date }} {{ appointmentData.start_time || '' }}</text>
        </view>
        <view class="info-item">
          <text class="label">支付状态：</text>
          <text class="value">{{ appointmentData.parent_paid ? '✓ 已支付' : '✗ 未支付' }}</text>
        </view>
      </uni-card>

      <!-- 关联订单信息 -->
      <uni-card title="支付订单信息" :is-shadow="false" is-full v-if="orderData">
        <view class="info-item">
          <text class="label">订单ID：</text>
          <text class="value">{{ orderData._id }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单号：</text>
          <text class="value">{{ orderData.order_no }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单类型：</text>
          <text class="value">{{ getOrderTypeText(orderData.order_type) }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单金额：</text>
          <text class="value amount">¥{{ Number(orderData.amount || orderData.total_amount || 0).toFixed(2) }}</text>
        </view>
        <view class="info-item">
          <text class="label">订单状态：</text>
          <text class="value" :class="getOrderStatusClass(orderData.status)">{{ getOrderStatusText(orderData.status) }}</text>
        </view>
        <view class="info-item" v-if="orderData.out_trade_no">
          <text class="label">支付单号：</text>
          <text class="value">{{ orderData.out_trade_no }}</text>
        </view>
        <view class="info-item" v-if="orderData.payment_time">
          <text class="label">支付时间：</text>
          <text class="value">{{ formatTime(orderData.payment_time) }}</text>
        </view>
        <view class="info-item" v-if="orderData.transaction_id">
          <text class="label">交易号：</text>
          <text class="value">{{ orderData.transaction_id }}</text>
        </view>
        <view class="info-item" v-if="orderData.channel">
          <text class="label">支付渠道：</text>
          <text class="value">{{ orderData.channel === 'wxpay' ? '微信支付' : orderData.channel }}</text>
        </view>
        <view class="info-item" v-if="orderData.refund_amount">
          <text class="label">已退金额：</text>
          <text class="value">¥{{ Number(orderData.refund_amount).toFixed(2) }}</text>
        </view>
      </uni-card>

      <!-- 审核操作 -->
      <view v-if="canReview" class="review-actions">
        <uni-card title="审核操作" :is-shadow="false" is-full>
          <view class="review-tips">
            <text class="tip-text">⚠️ 通过审核后将自动执行退款操作，退款金额将原路返回用户账户</text>
          </view>
          <uni-forms ref="reviewForm" :model="reviewFormData" :rules="reviewRules">
            <uni-forms-item name="opinion" label="审核意见">
              <uni-easyinput type="textarea" v-model="reviewFormData.opinion" placeholder="请输入审核意见（可选，驳回时建议填写原因）" :maxlength="500"></uni-easyinput>
            </uni-forms-item>
          </uni-forms>
          <view class="action-buttons">
            <button type="primary" class="uni-button approve-btn" @click="handleReview('approve')" :loading="reviewing">
              <text v-if="!reviewing">✓ 通过审核并退款</text>
              <text v-else>处理中...</text>
            </button>
            <button type="warn" class="uni-button reject-btn" @click="handleReview('reject')" :loading="reviewing">
              <text v-if="!reviewing">✗ 驳回申请</text>
              <text v-else>处理中...</text>
            </button>
          </view>
        </uni-card>
      </view>
      
      <!-- 已审核状态提示 -->
      <view v-else-if="refundData && (refundData.status === 'success' || refundData.status === 'rejected')" class="reviewed-status">
        <uni-card title="审核结果" :is-shadow="false" is-full>
          <view class="status-info">
            <text class="status-text" :class="getStatusClass(refundData.status)">
              {{ refundData.status === 'success' ? '✓ 退款已完成' : '✗ 退款已驳回' }}
            </text>
            <text v-if="refundData.review_opinion" class="opinion-text">{{ refundData.review_opinion }}</text>
            <text v-if="refundData.review_time" class="review-time">审核时间：{{ formatTime(refundData.review_time) }}</text>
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
        refundData: null,
        orderData: null,
        appointmentData: null,
        teacherName: '',
        loading: true,
        reviewing: false,
        reviewFormData: {
          opinion: ''
        },
        reviewRules: {
          opinion: {
            rules: [
              { maxLength: 500, errorMessage: '审核意见不能超过500字' }
            ]
          }
        }
      }
    },
    computed: {
      canReview() {
        if (!this.refundData) {
          return false
        }
        
        // 只有状态为 pending 或 processing 的才能进行平台审核
        return ['pending', 'processing'].includes(this.refundData.status)
      },
      refundAmount() {
        if (!this.refundData) return '0.00'
        return Number(this.refundData.amount || 0).toFixed(2)
      }
    },
    onLoad(options) {
      if (options.appointment_id) {
        this.appointmentId = options.appointment_id
        this.loadRefundData()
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
      async loadRefundData() {
        try {
          this.loading = true
          console.log('[退款审核] 开始加载退款数据, appointment_id:', this.appointmentId)
          
          // 优先使用云对象查询（管理员模式），这是最可靠的方式
          let refundRes = null
          try {
            const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
            const detailRes = await paymentRefund.getDetail({
              appointment_id: this.appointmentId,
              isAdmin: true
            })
            
            if (detailRes.code === 0 && detailRes.data) {
              console.log('[退款审核] ✅ 退款数据加载成功（云对象查询）')
              refundRes = {
                data: [detailRes.data]
              }
            } else {
              console.warn('[退款审核] ⚠️ 云对象查询失败:', detailRes.message)
            }
          } catch (cloudErr) {
            console.error('[退款审核] ❌ 云对象调用失败:', cloudErr.message)
          }
          
          // 如果云对象查询失败，尝试直接数据库查询（可能因权限问题失败，但不影响功能）
          if (!refundRes || !refundRes.data || refundRes.data.length === 0) {
            try {
              const queryResult = await db.collection('payment-refunds')
                .where({
                  appointment_id: this.appointmentId
                })
                .orderBy('create_time', 'desc')
                .limit(1)
                .get()
              
              if (queryResult && queryResult.data && queryResult.data.length > 0) {
                console.log('[退款审核] ✅ 退款数据加载成功（直接查询）')
                refundRes = {
                  data: Array.isArray(queryResult.data) ? queryResult.data : []
                }
              }
            } catch (err) {
              // 静默失败，可能是权限问题，不影响功能
              console.debug('[退款审核] 直接查询失败（可能是权限问题）:', err.message)
            }
          }
          
          if (refundRes && refundRes.data && refundRes.data.length > 0) {
            this.refundData = refundRes.data[0]
            if (this.refundData.teacher_id) this.loadTeacherName(this.refundData.teacher_id)
            console.log('[退款审核] 退款数据加载成功:', {
              refund_id: this.refundData._id,
              order_id: this.refundData.order_id,
              status: this.refundData.status,
              teacher_review_status: this.refundData.teacher_review_status,
              teacher_id: this.refundData.teacher_id
            })
            
            // canReview 会自动计算，无需手动触发
            
            // 加载关联订单信息（静默失败，不影响主要功能）
            if (this.refundData.order_id) {
              try {
                const orderRes = await db.collection('payment-orders')
                  .doc(this.refundData.order_id)
                  .get()
                
                if (orderRes.data && orderRes.data.length > 0) {
                  this.orderData = orderRes.data[0]
                  console.log('[退款审核] ✅ 订单信息加载成功')
                }
              } catch (orderError) {
                // 静默失败，可能是权限问题，不影响退款审核功能
                console.debug('[退款审核] 订单信息加载失败（可能是权限问题）:', orderError.message)
              }
            }
            
            // 加载关联预约信息（静默失败，不影响主要功能）
            if (this.refundData.appointment_id) {
              try {
                const appointmentRes = await db.collection('appointments')
                  .doc(this.refundData.appointment_id)
                  .get()
                
                if (appointmentRes.data && appointmentRes.data.length > 0) {
                  this.appointmentData = appointmentRes.data[0]
                  console.log('[退款审核] ✅ 预约信息加载成功')
                }
              } catch (appointmentError) {
                // 静默失败，可能是权限问题，不影响退款审核功能
                console.debug('[退款审核] 预约信息加载失败（可能是权限问题）:', appointmentError.message)
              }
            }
          } else {
            console.warn('[退款审核] ⚠️ 未找到退款申请, appointment_id:', this.appointmentId)
            
            uni.showModal({
              title: '提示',
              content: '未找到该预约的退款申请。\n\n可能的原因：\n1. 该预约尚未提交退款申请\n2. 退款申请已被处理\n\n请检查预约列表中的退款状态。',
              showCancel: false,
              success: () => {
                uni.navigateBack()
              }
            })
          }
        } catch (error) {
          console.error('[退款审核] 加载退款数据失败:', {
            error,
            message: error.message,
            errCode: error.errCode,
            errMsg: error.errMsg,
            stack: error.stack,
            appointmentId: this.appointmentId
          })
          
          let errorMsg = '加载退款数据失败'
          if (error.message) {
            errorMsg = error.message
          } else if (error.errMsg) {
            errorMsg = error.errMsg
          } else if (error.errCode) {
            errorMsg = `错误代码: ${error.errCode}`
          }
          
          uni.showModal({
            title: '加载失败',
            content: errorMsg + '，请检查网络连接或联系管理员',
            showCancel: false,
            success: () => {
              uni.navigateBack()
            }
          })
        } finally {
          this.loading = false
        }
      },
      async loadTeacherName(teacherId) {
        if (!teacherId) return
        try {
          const res = await db.collection('teacher-profiles').where({ teacher_id: teacherId }).field('display_name').limit(1).get()
          const list = res.result?.data || res.data || []
          this.teacherName = list[0] ? (list[0].display_name || '') : ''
        } catch (e) {
          this.teacherName = ''
        }
      },
      async handleReview(action) {
        if (!this.refundData) return
        
        const actionText = action === 'approve' ? '通过' : '驳回'
        const confirmContent = action === 'approve' 
          ? `确定要通过该退款申请吗？\n\n退款金额：¥${this.refundAmount}\n通过后将自动执行退款操作，退款将原路返回用户账户。`
          : `确定要驳回该退款申请吗？\n\n建议填写驳回原因，以便用户了解情况。`
        
        uni.showModal({
          title: '确认审核',
          content: confirmContent,
          confirmText: action === 'approve' ? '确认通过' : '确认驳回',
          cancelText: '取消',
          success: async (res) => {
            if (res.confirm) {
              await this.submitReview(action)
            }
          }
        })
      },
      async submitReview(action) {
        try {
          this.reviewing = true
          
          const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
          const result = await paymentRefund.review({
            refund_id: this.refundData._id,
            action: action,
            opinion: this.reviewFormData.opinion || '',
            isAdmin: true // 后台管理系统，使用管理员模式，跳过 token 验证
          })
          
          if (result.code === 0) {
            const successMessage = action === 'approve' 
              ? `审核通过，退款已处理\n退款金额：¥${this.refundAmount}`
              : '已驳回退款申请'
            
            uni.showModal({
              title: '审核成功',
              content: successMessage,
              showCancel: false,
              success: () => {
                // 刷新数据
                this.loadRefundData()
                // 通知列表页刷新
                const eventChannel = this.getOpenerEventChannel()
                if (eventChannel) {
                  eventChannel.emit('refreshData')
                }
                // 延迟返回，让用户看到成功提示
                setTimeout(() => {
                  uni.navigateBack()
                }, 1500)
              }
            })
          } else {
            throw new Error(result.message || '审核失败')
          }
        } catch (error) {
          console.error('审核失败:', error)
          uni.showModal({
            title: '审核失败',
            content: error.message || '操作失败，请重试',
            showCancel: false
          })
        } finally {
          this.reviewing = false
        }
      },
      formatTime(timestamp) {
        if (!timestamp) return '-'
        const date = new Date(timestamp)
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
      },
      getStatusText(status) {
        const statusMap = {
          'pending': '待审核',
          'processing': '处理中',
          'success': '退款成功',
          'rejected': '已驳回',
          'approved': '已通过',
          'completed': '已完成'
        }
        return statusMap[status] || status
      },
      getStatusClass(status) {
        const classMap = {
          'pending': 'status-pending',
          'processing': 'status-processing',
          'success': 'status-success',
          'rejected': 'status-rejected',
          'approved': 'status-approved',
          'completed': 'status-completed'
        }
        return classMap[status] || ''
      },
      getReviewStatusText(status) {
        const statusMap = {
          'pending': '待审核',
          'approved': '已同意',
          'rejected': '已拒绝'
        }
        return statusMap[status] || status
      },
      getReviewStatusClass(status) {
        const classMap = {
          'pending': 'status-pending',
          'approved': 'status-success',
          'rejected': 'status-rejected'
        }
        return classMap[status] || ''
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
      },
      getOrderTypeText(type) {
        const typeMap = {
          'course_fee': '课程费',
          'deposit': '保证金',
          'trial': '试课',
          'regular': '正式课程',
          'teacher_deposit': '教师保证金'
        }
        return typeMap[type] || type
      },
      getAppointmentStatusText(status) {
        const statusMap = {
          'contact_request': '联系请求',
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
      getAppointmentStatusClass(status) {
        const classMap = {
          'pending_payment': 'status-pending',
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
      previewImage(current, urls) {
        uni.previewImage({
          current: current,
          urls: urls
        })
      }
    }
  }
</script>

<style>
  .uni-container {
    padding: 20rpx;
  }
  
  .uni-loading, .uni-empty {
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
    min-width: 160rpx;
    color: #666;
    font-weight: 500;
  }
  
  .info-item .value {
    flex: 1;
    color: #333;
  }
  
  .info-item .value.amount {
    color: #f56c6c;
    font-size: 32rpx;
    font-weight: bold;
  }
  
  .status-pending {
    color: #e6a23c;
  }
  
  .status-processing {
    color: #409eff;
  }
  
  .status-success {
    color: #67c23a;
  }
  
  .status-rejected {
    color: #f56c6c;
  }
  
  .status-approved {
    color: #67c23a;
  }
  
  .status-completed {
    color: #909399;
  }
  
  .image-list {
    display: flex;
    flex-wrap: wrap;
    margin-top: 10rpx;
  }
  
  .refund-image {
    width: 200rpx;
    height: 200rpx;
    margin-right: 20rpx;
    margin-bottom: 20rpx;
    border-radius: 8rpx;
  }
  
  .review-actions {
    margin-top: 20rpx;
  }
  
  .action-buttons {
    display: flex;
    gap: 20rpx;
    margin-top: 30rpx;
  }
  
  .action-buttons .uni-button {
    flex: 1;
    margin: 0 10rpx;
  }

  .approve-btn {
    background-color: #67c23a;
    border-color: #67c23a;
  }

  .reject-btn {
    background-color: #f56c6c;
    border-color: #f56c6c;
  }

  .review-tips {
    background-color: #fff7e6;
    border-left: 4rpx solid #e6a23c;
    padding: 20rpx;
    margin-bottom: 20rpx;
    border-radius: 4rpx;
  }

  .tip-text {
    color: #e6a23c;
    font-size: 26rpx;
    line-height: 1.6;
  }

  .reviewed-status {
    margin-top: 20rpx;
  }

  .status-info {
    text-align: center;
    padding: 20rpx;
  }

  .status-text {
    display: block;
    font-size: 32rpx;
    font-weight: bold;
    margin-bottom: 20rpx;
  }

  .opinion-text {
    display: block;
    color: #666;
    font-size: 28rpx;
    line-height: 1.6;
    margin-bottom: 20rpx;
    text-align: left;
  }

  .review-time {
    display: block;
    color: #999;
    font-size: 24rpx;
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
</style>

