<template>
  <view class="uni-container">
    <view v-if="loading" class="uni-loading">
      <text>加载中...</text>
    </view>
    <view v-else-if="!refundData" class="uni-empty">
      <text>未找到退款申请</text>
    </view>
    <view v-else>
      <!-- 审核流程提示 -->
      <view class="review-flow-card" :class="{ 'is-blocked': !canReview && isRefundReviewPending }">
        <view class="flow-main">
          <text class="flow-title">{{ canReview ? '平台可审核' : reviewStatusTitle }}</text>
          <text class="flow-desc">{{ reviewStatusDesc }}</text>
        </view>
        <view class="flow-tags">
          <text class="flow-tag">退款：{{ getStatusText(refundData.status) }}</text>
          <text class="flow-tag" :class="getReviewStatusClass(refundData.teacher_review_status)" v-if="refundData.teacher_review_status">教师：{{ getReviewStatusText(refundData.teacher_review_status) }}</text>
        </view>
      </view>

      <view class="quick-links">
        <button class="uni-button link-btn" size="mini" type="default" @click="goOrderDetail">订单详情</button>
        <button class="uni-button link-btn" size="mini" type="default" @click="goChat">聊天记录</button>
        <button class="uni-button link-btn" size="mini" type="default" @click="goAppointment">预约详情</button>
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
            <image v-for="(img, idx) in refundData.images" :key="idx" :src="displayImageUrl(img)" mode="aspectFill" class="refund-image" @click="previewImage(displayImageUrl(img), (refundData.images || []).map(displayImageUrl))"></image>
          </view>
        </view>
      </uni-card>

      <!-- 教师课酬打款状态（审核通过后必须关注） -->
      <uni-card
        v-if="showTeacherPayCard"
        title="教师课酬打款"
        :is-shadow="false"
        is-full
      >
        <view class="info-item">
          <text class="label">应打课酬：</text>
          <text class="value amount">¥{{ teacherIncomeText }}</text>
        </view>
        <view class="info-item">
          <text class="label">打款状态：</text>
          <text class="value" :class="needTeacherRepair ? 'status-rejected' : 'status-success'">
            {{ teacherPayStatusText }}
          </text>
        </view>
        <view class="info-item" v-if="teacherPayFailReason">
          <text class="label">失败原因：</text>
          <text class="value status-rejected">{{ teacherPayFailReason }}</text>
        </view>
        <view v-if="needTeacherRepair" class="repair-tip">
          家长退款已成功，但教师微信打款未成功。请点击下方「补打教师课酬」重试，直到成功或待确认。
        </view>
        <view class="repair-actions" v-if="needTeacherRepair">
          <button
            class="uni-button"
            type="warn"
            size="mini"
            :loading="repairing"
            :disabled="repairing"
            @click="repairTeacherPay"
          >补打教师课酬</button>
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
      <view v-else-if="isRefundReviewPending" class="review-waiting">
        <uni-card title="平台审核暂不可操作" :is-shadow="false" is-full>
          <view class="waiting-box">
            <text class="waiting-title">{{ reviewStatusTitle }}</text>
            <text class="waiting-desc">{{ reviewStatusDesc }}</text>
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
  import { requireAuditAccess } from '@/js_sdk/utils/requireAuditAccess.js'
  import { displayImageUrl } from '../../js_sdk/utils/cloudFile.js'
  import { PERMISSION } from '@/js_sdk/utils/adminAccess.js'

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
        repairing: false,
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
      isRefundReviewPending() {
        return this.refundData && ['pending', 'processing'].includes(this.refundData.status)
      },
      isTeacherReviewPending() {
        return this.refundData && this.refundData.teacher_review_status === 'pending'
      },
      canReview() {
        if (!this.refundData) {
          return false
        }
        // 待审核/处理中均可由平台直接审核
        return this.isRefundReviewPending
      },
      reviewStatusTitle() {
        if (!this.refundData) return '未找到退款申请'
        if (this.canReview) return '平台可审核'
        if (this.refundData.status === 'success' || this.refundData.status === 'completed') return '退款已完成'
        if (this.refundData.status === 'rejected') return '退款已驳回'
        return '暂不可审核'
      },
      reviewStatusDesc() {
        if (!this.refundData) return ''
        if (this.canReview) {
          if (this.isTeacherReviewPending) {
            return '家长已申请退款，平台可直接审核通过或驳回（无需等待教师）。'
          }
          return '平台可进行最终审核，通过后将按退款金额原路退回。'
        }
        if (this.refundData.status === 'success' || this.refundData.status === 'completed') return '该退款申请已经完成处理，无需再次审核。'
        if (this.refundData.status === 'rejected') return '该退款申请已被驳回，无需再次审核。'
        return '当前状态不满足平台审核条件，请刷新后再试。'
      },
      refundAmount() {
        if (!this.refundData) return '0.00'
        return Number(this.refundData.amount || 0).toFixed(2)
      },
      teacherIncomeText() {
        const fromRefund = Number(this.refundData && this.refundData.teacher_income || 0)
        const fromApt = Number(this.appointmentData && this.appointmentData.teacher_income || 0)
        const val = fromRefund > 0 ? fromRefund : fromApt
        return val.toFixed(2)
      },
      showTeacherPayCard() {
        if (!this.refundData) return false
        if (!['success', 'completed', 'processing'].includes(this.refundData.status)) return false
        const income = Number(this.teacherIncomeText)
        const isTrial = (this.appointmentData && this.appointmentData.course_type === 'trial') ||
          this.refundData.refund_type === 'refund_cancel' ||
          income > 0
        return isTrial && income > 0
      },
      needTeacherRepair() {
        if (!this.showTeacherPayCard) return false
        if (this.appointmentData && this.appointmentData.teacher_paid_wechat) return false
        if (this.refundData.teacher_settled === true) {
          const st = this.refundData.teacher_pay_status || ''
          if (['ok', 'success', 'completed', 'wait_confirm', 'pending'].includes(st)) return false
        }
        const st = this.refundData.teacher_pay_status ||
          (this.appointmentData && this.appointmentData.teacher_pay_status) || ''
        if (['ok', 'success', 'completed', 'wait_confirm', 'pending'].includes(st)) return false
        return true
      },
      teacherPayStatusText() {
        if (this.needTeacherRepair) return '未打款 / 打款失败（需补打）'
        const st = this.refundData.teacher_pay_status ||
          (this.appointmentData && this.appointmentData.teacher_pay_status) || ''
        if (st === 'wait_confirm') return '已发起，待教师微信确认收款'
        if (st === 'pending') return '微信处理中'
        if (this.refundData.teacher_settled || (this.appointmentData && this.appointmentData.teacher_paid_wechat)) {
          return '已打款成功'
        }
        return st || '未知'
      },
      teacherPayFailReason() {
        return this.refundData.teacher_pay_fail_reason ||
          (this.appointmentData && this.appointmentData.teacher_pay_fail_reason) || ''
      }
    },
    onLoad(options) {
      if (!requireAuditAccess(this, PERMISSION.AUDIT_REFUND)) return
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
      displayImageUrl,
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
      goOrderDetail() {
        const orderId = this.refundData && (this.refundData.order_id || (this.orderData && this.orderData._id))
        if (!orderId) {
          uni.showToast({ title: '未找到关联订单', icon: 'none' })
          return
        }
        uni.navigateTo({ url: `/pages/payment-orders/detail?id=${orderId}` })
      },
      goChat() {
        const query = []
        if (this.appointmentId) query.push(`appointment_id=${this.appointmentId}`)
        const conversationId = this.appointmentData && this.appointmentData.conversation_id
        if (conversationId) query.push(`conversation_id=${conversationId}`)
        if (this.refundData && this.refundData.teacher_id) {
          query.push(`teacher_id=${this.refundData.teacher_id}`)
        }
        if (this.refundData && this.refundData.payer_id) {
          query.push(`parent_id=${this.refundData.payer_id}`)
        }
        if (!query.length) {
          uni.showToast({ title: '未找到关联聊天', icon: 'none' })
          return
        }
        uni.navigateTo({ url: `/pages/chat-conversations/messages?${query.join('&')}` })
      },
      goAppointment() {
        if (!this.appointmentId) {
          uni.showToast({ title: '缺少预约ID', icon: 'none' })
          return
        }
        uni.navigateTo({ url: `/pages/appointments/detail?id=${this.appointmentId}` })
      },
      async handleReview(action) {
        if (!this.refundData) return
        if (!this.canReview) {
          uni.showModal({
            title: '暂不可审核',
            content: this.reviewStatusDesc || '当前退款状态不满足平台审核条件',
            showCancel: false
          })
          return
        }
        
        const confirmContent = action === 'approve' 
          ? `确定要通过该退款申请吗？\n\n家长退款：¥${this.refundAmount}\n试课单将同时尝试向教师打 70% 课酬到微信零钱。\n若教师打款失败，审核页会提示并可「补打教师课酬」。`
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
      async repairTeacherPay() {
        if (!this.refundData || this.repairing) return
        const ok = await new Promise((resolve) => {
          uni.showModal({
            title: '补打教师课酬',
            content: `确认向教师微信零钱补打 ¥${this.teacherIncomeText}？`,
            success: (r) => resolve(!!r.confirm)
          })
        })
        if (!ok) return
        this.repairing = true
        try {
          const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
          const res = await paymentRefund.repairTeacherPay({
            order_id: this.refundData.order_id || (this.orderData && this.orderData._id) || '',
            appointment_id: this.appointmentId || this.refundData.appointment_id || '',
            isAdmin: true
          })
          uni.showModal({
            title: res.code === 0 ? '补打结果' : '补打失败',
            content: res.message || (res.code === 0 ? '已处理' : '请查看云函数日志'),
            showCancel: false
          })
          await this.loadRefundData()
          const eventChannel = this.getOpenerEventChannel()
          if (eventChannel) eventChannel.emit('refreshData')
        } catch (e) {
          uni.showModal({
            title: '补打失败',
            content: e.message || '网络异常',
            showCancel: false
          })
        } finally {
          this.repairing = false
        }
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
            const eventChannel = this.getOpenerEventChannel()
            if (eventChannel) eventChannel.emit('refreshData')

            if (action === 'approve' && result.data && result.data.need_teacher_repair) {
              const failReason = result.data.teacher_pay_fail_reason || '未知原因'
              uni.showModal({
                title: '家长退款已成功',
                content: `教师课酬打款失败：${failReason}\n\n是否立即补打教师课酬？`,
                confirmText: '立即补打',
                cancelText: '稍后处理',
                success: async (modalRes) => {
                  await this.loadRefundData()
                  if (modalRes.confirm) {
                    await this.repairTeacherPay()
                  }
                }
              })
              return
            }

            const successMessage = action === 'approve'
              ? (result.message || `审核通过，退款已处理\n退款金额：¥${this.refundAmount}`)
              : '已驳回退款申请'

            uni.showModal({
              title: '审核成功',
              content: successMessage,
              showCancel: false,
              success: () => {
                this.loadRefundData()
                if (action !== 'approve' || !(result.data && result.data.need_teacher_repair)) {
                  setTimeout(() => {
                    uni.navigateBack()
                  }, 1200)
                }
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
          'deposit': '信息费',
          'trial': '试课',
          'regular': '正式课程',
          'teacher_deposit': '教师保证金（旧）'
        }
        return typeMap[type] || type
      },
      getAppointmentStatusText(status) {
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
      getAppointmentStatusClass(status) {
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

  .quick-links {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
    margin-bottom: 20rpx;
  }

  .link-btn {
    margin: 0;
  }
  
  .uni-loading, .uni-empty {
    text-align: center;
    padding: 100rpx 0;
    color: #999;
  }

  .review-flow-card {
    display: flex;
    justify-content: space-between;
    gap: 20rpx;
    padding: 22rpx 24rpx;
    margin-bottom: 20rpx;
    background: #f0f9ff;
    border: 1rpx solid #bae6fd;
    border-left: 8rpx solid #409eff;
    border-radius: 12rpx;
  }

  .review-flow-card.is-blocked {
    background: #fff7ed;
    border-color: #fed7aa;
    border-left-color: #e6a23c;
  }

  .flow-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
  }

  .flow-title {
    font-size: 30rpx;
    font-weight: 700;
    color: #1f2937;
  }

  .flow-desc {
    font-size: 26rpx;
    color: #666;
    line-height: 1.6;
  }

  .flow-tags {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10rpx;
  }

  .flow-tag {
    padding: 6rpx 14rpx;
    border-radius: 999rpx;
    background: #fff;
    border: 1rpx solid #e5e7eb;
    font-size: 24rpx;
    color: #666;
    white-space: nowrap;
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
  
  .repair-tip {
    margin-top: 8px;
    padding: 10px 12px;
    background: #fef0f0;
    color: #f56c6c;
    border-radius: 6px;
    font-size: 13px;
    line-height: 1.5;
  }

  .repair-actions {
    margin-top: 12px;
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

  .review-waiting {
    margin-top: 20rpx;
  }

  .waiting-box {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
    padding: 20rpx;
    background: #fff7ed;
    border-left: 6rpx solid #e6a23c;
    border-radius: 8rpx;
  }

  .waiting-title {
    font-size: 30rpx;
    font-weight: 700;
    color: #b45309;
  }

  .waiting-desc {
    font-size: 26rpx;
    color: #666;
    line-height: 1.6;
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

