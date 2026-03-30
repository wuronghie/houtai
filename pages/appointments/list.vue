<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="请输入搜索内容" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="appointment_no,type,parent_id,teacher_id,status,reject_reason,cancel_reason,notes,refund_status,total_amount,parent_paid,deposit_paid,create_time,date,start_time" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <view v-if="loading" class="loading-container">
          <text>加载中...</text>
        </view>
        <view v-else-if="error && error.message" class="error-container">
          <text>{{ error.message }}</text>
        </view>
        <view v-else-if="!data || data.length === 0" class="empty-container">
          <text>暂无数据</text>
        </view>
        <view v-else class="appointment-list">
          <uni-card v-for="(item,index) in data" :key="index" :title="`预约号：${item.appointment_no}`" :is-shadow="true" is-full class="appointment-card">
            <view class="card-content">
              <!-- 基本信息 -->
              <view class="info-section">
                <view class="info-row">
                  <text class="info-label">家长：</text>
                  <text class="info-value">{{ parentNameMap[item.parent_id] || item.parent_id }}</text>
                </view>
                <view class="info-row">
                  <text class="info-label">教师：</text>
                  <text class="info-value">{{ teacherNameMap[item.teacher_id] || item.teacher_id }}</text>
                </view>
                <view class="info-row">
                  <text class="info-label">预约类型：</text>
                  <text class="info-value">{{ getTypeText(item.type || item.course_type) }}</text>
                </view>
                <view class="info-row">
                  <text class="info-label">预约状态：</text>
                  <text class="info-value" :class="getStatusClass(item.status)">{{ getStatusText(item.status) }}</text>
                </view>
                <view class="info-row" v-if="item.total_amount">
                  <text class="info-label">课程金额：</text>
                  <text class="info-value amount">¥{{ Number(item.total_amount).toFixed(2) }}</text>
                </view>
                <view class="info-row" v-if="item.date">
                  <text class="info-label">上课时间：</text>
                  <text class="info-value">{{ item.date }} {{ item.start_time || '' }}</text>
                </view>
              </view>

              <!-- 支付状态 -->
              <view class="payment-section">
                <view class="status-badge" :class="{'paid': item.parent_paid, 'unpaid': !item.parent_paid}">
                  <text>{{ item.parent_paid ? '✓ 已支付课程费' : '✗ 未支付课程费' }}</text>
                </view>
                <view class="status-badge" :class="{'paid': item.deposit_paid, 'unpaid': !item.deposit_paid}">
                  <text>{{ item.deposit_paid ? '✓ 已支付保证金' : '✗ 未支付保证金' }}</text>
                </view>
              </view>

              <!-- 退款状态 -->
              <view class="refund-section" v-if="item.refund_status || item.status === 'refunding' || item.status === 'refunded'">
                <view class="refund-badge" :class="getRefundStatusClass(item.refund_status || item.status)">
                  <text>{{ getRefundStatusText(item.refund_status || item.status) }}</text>
                </view>
              </view>

              <!-- 操作按钮 -->
              <view class="action-section">
                <button @click="viewDetail(item._id)" class="action-btn detail-btn" size="mini" type="default">查看详情</button>
                <button @click="viewOrder(item._id)" class="action-btn order-btn" size="mini" type="primary">查看订单</button>
                <button v-if="item.refund_status === 'pending' || item.refund_status === 'processing' || item.status === 'refunding'" 
                        @click="navigateToRefundReview(item._id)" 
                        class="action-btn refund-btn" 
                        size="mini" 
                        type="warning">退款审核</button>
                <button @click="navigateTo('./edit?id='+item._id, false)" class="action-btn edit-btn" size="mini" type="default">修改</button>
              </view>
            </view>
          </uni-card>
        </view>
        <view class="uni-pagination-box">
          <uni-pagination show-icon :page-size="pagination.size" v-model="pagination.current" :total="pagination.count" @change="onPageChanged" />
        </view>
      </unicloud-db>
    </view>
  </view>
</template>

<script>
  import { enumConverter, filterToWhere } from '../../js_sdk/validator/appointments.js';

  const db = uniCloud.database()
  // 表查询配置
  const dbOrderBy = '' // 排序字段
  const dbSearchFields = [] // 模糊搜索字段，支持模糊搜索的字段列表。联表查询格式: 主表字段名.副表字段名，例如用户表关联角色表 role.role_name
  // 分页配置
  const pageSize = 20
  const pageCurrent = 1

  const orderByMapping = {
    "ascending": "asc",
    "descending": "desc"
  }

  export default {
    data() {
      return {
        collectionList: "appointments",
        query: '',
        where: '',
        orderby: dbOrderBy,
        orderByFieldName: "",
        selectedIndexs: [],
        options: {
          pageSize,
          pageCurrent,
          filterData: {
            "type_localdata": [
              {
                "value": "trial",
                "text": "trial"
              },
              {
                "value": "regular",
                "text": "regular"
              }
            ],
            "status_localdata": [
              {
                "value": "contact_request",
                "text": "contact_request"
              },
              {
                "value": "pending_payment",
                "text": "pending_payment"
              },
              {
                "value": "pending_confirm",
                "text": "pending_confirm"
              },
              {
                "value": "confirmed",
                "text": "confirmed"
              },
              {
                "value": "rejected",
                "text": "rejected"
              },
              {
                "value": "in_progress",
                "text": "in_progress"
              },
              {
                "value": "completed",
                "text": "completed"
              },
              {
                "value": "cancelled",
                "text": "cancelled"
              },
              {
                "value": "refunding",
                "text": "refunding"
              },
              {
                "value": "refunded",
                "text": "refunded"
              }
            ]
          },
          ...enumConverter
        },
        imageStyles: {
          width: 64,
          height: 64
        },
        exportExcel: {
          "filename": "appointments.xls",
          "type": "xls",
          "fields": {
            "appointment_no": "appointment_no",
            "type": "type",
            "parent_id": "parent_id",
            "teacher_id": "teacher_id",
            "status": "status",
            "reject_reason": "reject_reason",
            "cancel_reason": "cancel_reason",
            "notes": "notes"
          }
        },
        exportExcelData: [],
        parentNameMap: {},
        teacherNameMap: {}
      }
    },
    onLoad() {
      this._filter = {}
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      async onqueryload(data) {
        this.exportExcelData = data || []
        this.parentNameMap = {}
        this.teacherNameMap = {}
        const parentIds = [...new Set((data || []).map(d => d.parent_id).filter(Boolean))]
        const teacherIds = [...new Set((data || []).map(d => d.teacher_id).filter(Boolean))]
        const dbCmd = db.command
        try {
          if (teacherIds.length) {
            const tr = await db.collection('teacher-profiles').where({ teacher_id: dbCmd.in(teacherIds) }).field('teacher_id,display_name').get()
            const tList = tr.result?.data || tr.data || []
            tList.forEach(p => { this.teacherNameMap[p.teacher_id] = p.display_name || p.teacher_id })
          }
          const allIds = [...new Set([...parentIds, ...teacherIds])]
          if (allIds.length) {
            const ur = await db.collection('uni-id-users').where({ _id: dbCmd.in(allIds) }).field('_id,nickname,username').get()
            const uList = ur.result?.data || ur.data || []
            uList.forEach(u => {
              const name = u.nickname || u.username || u._id
              if (parentIds.includes(u._id)) this.parentNameMap[u._id] = name
              if (teacherIds.includes(u._id) && !this.teacherNameMap[u._id]) this.teacherNameMap[u._id] = name
            })
          }
        } catch (e) {
          console.error('fetch names', e)
        }
      },
      getWhere() {
        const query = this.query.trim()
        if (!query) {
          return ''
        }
        const queryRe = new RegExp(query, 'i')
        return dbSearchFields.map(name => queryRe + '.test(' + name + ')').join(' || ')
      },
      search() {
        const newWhere = this.getWhere()
        this.where = newWhere
        this.$nextTick(() => {
          this.loadData()
        })
      },
      loadData(clear = true) {
        this.$refs.udb.loadData({
          clear
        })
      },
      onPageChanged(e) {
        this.selectedIndexs.length = 0
        this.$refs.table.clearSelection()
        this.$refs.udb.loadData({
          current: e.current
        })
      },
      navigateTo(url, clear) {
        // clear 表示刷新列表时是否清除页码，true 表示刷新并回到列表第 1 页，默认为 true
        uni.navigateTo({
          url,
          events: {
            refreshData: () => {
              this.loadData(clear)
            }
          }
        })
      },
      // 多选处理
      selectedItems() {
        var dataList = this.$refs.udb.dataList
        return this.selectedIndexs.map(i => dataList[i]._id)
      },
      // 批量删除
      delTable() {
        this.$refs.udb.remove(this.selectedItems(), {
          success:(res) => {
            this.$refs.table.clearSelection()
          }
        })
      },
      // 多选
      selectionChange(e) {
        this.selectedIndexs = e.detail.index
      },
      confirmDelete(id) {
        this.$refs.udb.remove(id, {
          success:(res) => {
            this.$refs.table.clearSelection()
          }
        })
      },
      sortChange(e, name) {
        this.orderByFieldName = name;
        if (e.order) {
          this.orderby = name + ' ' + orderByMapping[e.order]
        } else {
          this.orderby = ''
        }
        this.$refs.table.clearSelection()
        this.$nextTick(() => {
          this.$refs.udb.loadData()
        })
      },
      filterChange(e, name) {
        this._filter[name] = {
          type: e.filterType,
          value: e.filter
        }
        let newWhere = filterToWhere(this._filter, db.command)
        if (Object.keys(newWhere).length) {
          this.where = newWhere
        } else {
          this.where = ''
        }
        this.$nextTick(() => {
          this.$refs.udb.loadData()
        })
      },
      navigateToRefundReview(appointmentId) {
        this.navigateTo('./refund-review?appointment_id=' + appointmentId, false)
      },
      viewDetail(appointmentId) {
        this.navigateTo('./detail?id=' + appointmentId, false)
      },
      viewOrder(appointmentId) {
        this.navigateTo('./order-list?appointment_id=' + appointmentId, false)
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
      getRefundStatusText(status) {
        if (status === 'refunding') return '退款中'
        const statusMap = {
          'pending': '待审核退款',
          'processing': '退款处理中',
          'success': '退款成功',
          'rejected': '退款已驳回'
        }
        return statusMap[status] || ''
      },
      getRefundStatusClass(status) {
        if (status === 'refunding') return 'refund-processing'
        const classMap = {
          'pending': 'refund-pending',
          'processing': 'refund-processing',
          'success': 'refund-success',
          'rejected': 'refund-rejected'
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
}

.loading-container,
.error-container,
.empty-container {
  text-align: center;
  padding: 100rpx 0;
  color: #999;
}

.appointment-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.appointment-card {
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
  min-width: 140rpx;
  color: #666;
  font-size: 28rpx;
}

.info-value {
  flex: 1;
  color: #333;
  font-size: 28rpx;
}

.info-value.amount {
  color: #f56c6c;
  font-weight: bold;
  font-size: 32rpx;
}

.status-pending {
  color: #e6a23c;
}

.status-warning {
  color: #e6a23c;
}

.status-success {
  color: #67c23a;
}

.status-info {
  color: #409eff;
}

.status-danger {
  color: #f56c6c;
}

.status-muted {
  color: #909399;
}

.payment-section {
  display: flex;
  gap: 10rpx;
  margin-bottom: 20rpx;
  flex-wrap: wrap;
}

.status-badge {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.status-badge.paid {
  background-color: #f0f9ff;
  color: #67c23a;
  border: 1px solid #b3e19d;
}

.status-badge.unpaid {
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
}

.refund-section {
  margin-bottom: 20rpx;
}

.refund-badge {
  display: inline-block;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-size: 24rpx;
  font-weight: bold;
}

.refund-pending {
  background-color: #fff7e6;
  color: #e6a23c;
  border: 1px solid #f5dab1;
}

.refund-processing {
  background-color: #e6f7ff;
  color: #409eff;
  border: 1px solid #91d5ff;
}

.refund-success {
  background-color: #f6ffed;
  color: #67c23a;
  border: 1px solid #b7eb8f;
}

.refund-rejected {
  background-color: #fff1f0;
  color: #f56c6c;
  border: 1px solid #ffccc7;
}

.action-section {
  display: flex;
  gap: 10rpx;
  flex-wrap: wrap;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1px solid #eee;
}

.action-btn {
  flex: 1;
  min-width: 120rpx;
}

.uni-pagination-box {
  margin-top: 30rpx;
  padding: 20rpx 0;
}
</style>
