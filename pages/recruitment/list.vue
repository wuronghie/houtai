<template>
  <view class="uni-container">
    <view class="uni-header">
      <view class="uni-title">家长招募</view>
      <view class="uni-sub-title">按审核状态筛选，待审通过后教师端才可见</view>
    </view>
    <view class="uni-group" style="padding: 12px;">
      <view class="audit-tabs">
        <text
          v-for="t in auditTabs"
          :key="t.value"
          class="audit-tab"
          :class="{ active: auditFilter === t.value }"
          @click="onAuditTab(t.value)"
        >{{ t.label }}</text>
      </view>
      <button class="uni-button" type="default" size="mini" style="margin-top: 10px;" @click="load">刷新</button>
    </view>
    <uni-table border stripe :loading="loading" emptyText="暂无数据">
      <uni-tr>
        <uni-th align="center" width="200">ID</uni-th>
        <uni-th align="center">脱敏名</uni-th>
        <uni-th align="center">家长ID</uni-th>
        <uni-th align="center">科目/年级</uni-th>
        <uni-th align="center">业务状态</uni-th>
        <uni-th align="center">审核</uni-th>
        <uni-th align="center">响应数</uni-th>
        <uni-th align="center" width="220">操作</uni-th>
      </uni-tr>
      <uni-tr v-for="item in list" :key="item._id">
        <uni-td align="center">{{ item._id }}</uni-td>
        <uni-td align="center">{{ item.display_name }}</uni-td>
        <uni-td align="center">{{ item.parent_id }}</uni-td>
        <uni-td align="center">{{ item.subject }} / {{ item.student_grade }}</uni-td>
        <uni-td align="center">{{ item.status }}</uni-td>
        <uni-td align="center">{{ auditText(item) }}</uni-td>
        <uni-td align="center">{{ item.response_count || 0 }}</uni-td>
        <uni-td align="center">
          <button class="uni-button" size="mini" type="primary" @click="goDetail(item._id)">详情</button>
          <button
            v-if="item.status === 'open' && item.audit_status !== 'approved'"
            class="uni-button"
            size="mini"
            type="default"
            @click="approve(item._id)"
          >通过</button>
          <button
            v-if="item.status === 'open' && item.audit_status !== 'approved'"
            class="uni-button"
            size="mini"
            type="warn"
            @click="reject(item._id)"
          >拒绝</button>
          <button v-if="item.status === 'open'" class="uni-button" size="mini" type="warn" @click="forceClose(item._id)">下架</button>
        </uni-td>
      </uni-tr>
    </uni-table>
    <view class="uni-pagination-box">
      <uni-pagination show-icon :page-size="pageSize" v-model="page" :total="total" @change="onPage" />
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      list: [],
      page: 1,
      pageSize: 20,
      total: 0,
      loading: false,
      auditFilter: 'all',
      auditTabs: [
        { label: '全部', value: 'all' },
        { label: '待审核', value: 'pending' },
        { label: '已通过', value: 'approved' },
        { label: '已拒绝', value: 'rejected' }
      ]
    }
  },
  onLoad() {
    this.load()
  },
  methods: {
    auditText(item) {
      const a = item.audit_status
      if (a === 'pending') return '待审核'
      if (a === 'approved') return '已通过'
      if (a === 'rejected') return '已拒绝'
      return '待审核'
    },
    onAuditTab(v) {
      this.auditFilter = v
      this.page = 1
      this.load()
    },
    async load() {
      this.loading = true
      try {
        const rc = uniCloud.importObject('recruitment-center', { customUI: true })
        const payload = { page: this.page, pageSize: this.pageSize }
        if (this.auditFilter !== 'all') {
          payload.audit_status = this.auditFilter
        }
        const res = await rc.adminList(payload)
        if (res.code !== 0) {
          uni.showModal({ content: res.message || '加载失败', showCancel: false })
          return
        }
        this.list = res.data.list || []
        this.total = res.data.pagination?.total || 0
      } finally {
        this.loading = false
      }
    },
    onPage(e) {
      this.page = e.current
      this.load()
    },
    goDetail(id) {
      uni.navigateTo({ url: './detail?id=' + id })
    },
    async approve(id) {
      const rc = uniCloud.importObject('recruitment-center', { customUI: true })
      const res = await rc.adminAuditApprove({ recruitment_id: id })
      uni.showToast({ title: res.message || (res.code === 0 ? '已通过' : '失败'), icon: 'none' })
      if (res.code === 0) this.load()
    },
    async reject(id) {
      uni.showModal({
        title: '拒绝原因',
        editable: true,
        placeholderText: '选填，将展示给运营记录',
        success: async (r) => {
          if (!r.confirm) return
          const rc = uniCloud.importObject('recruitment-center', { customUI: true })
          const res = await rc.adminAuditReject({ recruitment_id: id, audit_remark: r.content || '' })
          uni.showToast({ title: res.message || (res.code === 0 ? '已拒绝' : '失败'), icon: 'none' })
          if (res.code === 0) this.load()
        }
      })
    },
    async forceClose(id) {
      const rc = uniCloud.importObject('recruitment-center', { customUI: true })
      const res = await rc.adminForceClose({ recruitment_id: id })
      uni.showToast({ title: res.message || (res.code === 0 ? '已下架' : '失败'), icon: 'none' })
      if (res.code === 0) this.load()
    }
  }
}
</script>

<style scoped>
.audit-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.audit-tab {
  padding: 6px 14px;
  font-size: 13px;
  border-radius: 4px;
  background: #f0f0f0;
  color: #666;
}
.audit-tab.active {
  background: #2979ff;
  color: #fff;
}
</style>
