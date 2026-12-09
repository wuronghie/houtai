<template>
  <view class="uni-container" style="padding: 16px;">
    <view v-if="recruitment">
      <view class="uni-title">招募详情</view>
      <view class="detail-row">ID：{{ recruitment._id }}</view>
      <view class="detail-row">家长：{{ parentLabel(recruitment) }}</view>
      <view class="detail-row">学生姓名：{{ recruitment.student_name || '—' }}</view>
      <view class="detail-row">家长 ID：{{ recruitment.parent_id }}</view>
      <view class="detail-row">科目/年级：{{ recruitment.subject }} / {{ recruitment.student_grade }}</view>
      <view class="detail-row">孩子性别：<text class="gender-pill" :class="'gender-' + studentGenderClass(recruitment.student_gender)">{{ studentGenderText(recruitment.student_gender) }}</text></view>
      <view class="detail-row">方式：{{ recruitment.lesson_mode }}</view>
      <view class="detail-row">招募金额：{{ budgetText(recruitment) }}</view>
      <view class="detail-row">预计信息费：{{ infoFeeText(recruitment) }}</view>
      <view class="detail-row">业务状态：{{ recruitment.status }}</view>
      <view class="detail-row">审核状态：{{ auditText(recruitment) }}</view>
      <view v-if="recruitment.audit_remark" class="detail-row">审核备注：{{ recruitment.audit_remark }}</view>
      <view v-if="recruitment.audited_at" class="detail-row">审核时间：{{ formatTime(recruitment.audited_at) }}</view>
      <view v-if="recruitment.audited_by" class="detail-row">审核人：{{ recruitment.audited_by }}</view>
      <view class="detail-row">目标：{{ recruitment.goal }}</view>
      <view class="detail-row">备注：{{ recruitment.remark }}</view>
      <view class="btn-row" v-if="recruitment.status === 'open'">
        <button
          v-if="recruitment.audit_status !== 'approved'"
          class="uni-button"
          type="primary"
          size="mini"
          @click="approve"
        >审核通过</button>
        <button
          v-if="recruitment.audit_status !== 'approved'"
          class="uni-button"
          type="warn"
          size="mini"
          @click="reject"
        >审核拒绝</button>
        <button class="uni-button" type="default" size="mini" @click="forceClose">强制下架</button>
      </view>
    </view>
    <view class="uni-title" style="margin-top: 24px;">教师响应</view>
    <uni-table border stripe emptyText="无">
      <uni-tr>
        <uni-th>教师ID</uni-th>
        <uni-th>预约ID</uni-th>
        <uni-th>信息费</uni-th>
        <uni-th>时间</uni-th>
      </uni-tr>
      <uni-tr v-for="(r, i) in responses" :key="r._id || i">
        <uni-td>{{ r.teacher_id }}</uni-td>
        <uni-td>{{ r.appointment_id }}</uni-td>
        <uni-td>{{ r.deposit_paid ? '已付' : '未付' }}</uni-td>
        <uni-td>{{ formatTime(r.create_time) }}</uni-td>
      </uni-tr>
    </uni-table>
  </view>
</template>

<script>
export default {
  data() {
    return {
      id: '',
      recruitment: null,
      responses: []
    }
  },
  onLoad(options) {
    this.id = options.id
    this.fetch()
  },
  methods: {
    parentLabel(item) {
      const name = String((item && item.student_name) || '').trim()
      if (name) return name + '家长'
      if (item && item.parent_label) return item.parent_label
      return '家长'
    },
    studentGenderText(gender) {
      if (gender === 'male' || gender === 1 || gender === '1') return '男孩'
      if (gender === 'female' || gender === 2 || gender === '2') return '女孩'
      return '性别未填'
    },
    studentGenderClass(gender) {
      if (gender === 'male' || gender === 1 || gender === '1') return 'male'
      if (gender === 'female' || gender === 2 || gender === '2') return 'female'
      return 'unknown'
    },
    auditText(r) {
      const a = r.audit_status
      if (a === 'pending') return '待审核'
      if (a === 'approved') return '已通过（教师端可见）'
      if (a === 'rejected') return '已拒绝（家长可修改后重审）'
      return '待审核（无字段视为待处理）'
    },
    lessonModeText(m) {
      if (m === 'online') return '线上'
      if (m === 'offline') return '线下'
      return m || '—'
    },
    budgetText(item) {
      const min = Number(item && item.budget_min)
      const max = Number(item && item.budget_max)
      const hasMin = Number.isFinite(min) && min > 0
      const hasMax = Number.isFinite(max) && max > 0
      if (hasMin && hasMax) return `${min} - ${max} 元/小时`
      if (hasMin) return `${min} 元/小时起`
      if (hasMax) return `最高 ${max} 元/小时`
      return '未填写'
    },
    infoFeeText(item) {
      const min = Number(item && item.budget_min)
      if (!Number.isFinite(min) || min <= 0) return '—'
      return `¥${(min * 2).toFixed(2)}（家长下限 × 2 小时）`
    },
    formatTime(t) {
      if (!t) return ''
      return new Date(t).toLocaleString()
    },
    async fetch() {
      const rc = uniCloud.importObject('recruitment-center', { customUI: true })
      const res = await rc.adminDetail({ recruitment_id: this.id })
      if (res.code !== 0) {
        uni.showModal({ content: res.message || '加载失败', showCancel: false })
        return
      }
      this.recruitment = res.data.recruitment
      this.responses = res.data.responses || []
    },
    async approve() {
      const rc = uniCloud.importObject('recruitment-center', { customUI: true })
      const res = await rc.adminAuditApprove({ recruitment_id: this.id })
      uni.showToast({ title: res.message || (res.code === 0 ? '已通过' : '失败'), icon: 'none' })
      if (res.code === 0) this.fetch()
    },
    async reject() {
      uni.showModal({
        title: '拒绝原因',
        editable: true,
        placeholderText: '选填',
        success: async (r) => {
          if (!r.confirm) return
          const rc = uniCloud.importObject('recruitment-center', { customUI: true })
          const res = await rc.adminAuditReject({ recruitment_id: this.id, audit_remark: r.content || '' })
          uni.showToast({ title: res.message || (res.code === 0 ? '已拒绝' : '失败'), icon: 'none' })
          if (res.code === 0) this.fetch()
        }
      })
    },
    async forceClose() {
      const rc = uniCloud.importObject('recruitment-center', { customUI: true })
      const res = await rc.adminForceClose({ recruitment_id: this.id })
      uni.showToast({ title: res.message || (res.code === 0 ? '已下架' : '失败'), icon: 'none' })
      if (res.code === 0) this.fetch()
    }
  }
}
</script>

<style scoped>
.detail-row { margin: 8px 0; font-size: 14px; }
.btn-row { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 8px; }
.gender-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 1.5;
}
.gender-pill.gender-male {
  color: #1677ff;
  background: #e6f4ff;
  border: 1px solid #b3d8ff;
}
.gender-pill.gender-female {
  color: #eb2f96;
  background: #fff0f6;
  border: 1px solid #ffadd2;
}
.gender-pill.gender-unknown {
  color: #999;
  background: #f5f5f5;
  border: 1px solid #e5e5e5;
}
</style>
