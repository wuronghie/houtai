<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索订单号/昵称/用户名/用户ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="order_no,appointment_id,parent_id,teacher_id,order_type,fee_kind,amount,total_amount,original_amount,discount_amount,user_coupon_id,coupon_id,platform_fee_rate,platform_fee,teacher_income,deposit_status,status" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange">
          <uni-tr>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'order_no')" sortable @sort-change="sortChange($event, 'order_no')">order_no</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'appointment_id')">appointment_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'parent_id')">parent_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_id')">教师</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.order_type_localdata" @filter-change="filterChange($event, 'order_type')">订单类型</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'original_amount')">原价</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'discount_amount')">优惠</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'amount')">实付</uni-th>
            <uni-th align="center">优惠券</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'platform_fee')">平台手续费</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_income')">教师收入</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.deposit_status_localdata" @filter-change="filterChange($event, 'deposit_status')">deposit_status</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata" @filter-change="filterChange($event, 'status')">status</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center">{{item.order_no}}</uni-td>
            <uni-td align="center">{{item.appointment_id}}</uni-td>
            <uni-td align="center">{{item.parent_id}}</uni-td>
            <uni-td align="center">
              <view class="name-cell"><text class="name">{{ teacherNameMap[item.teacher_id] || '-' }}</text><text class="id">ID：{{ item.teacher_id }}</text></view>
            </uni-td>
            <uni-td align="center">{{formatOrderType(item.order_type)}}</uni-td>
            <uni-td align="center">¥{{formatAmount(item.original_amount || item.total_amount || item.amount)}}</uni-td>
            <uni-td align="center">
              <text v-if="Number(item.discount_amount || 0) > 0" class="discount">-¥{{formatAmount(item.discount_amount)}}</text>
              <text v-else>-</text>
            </uni-td>
            <uni-td align="center"><text class="pay-amount">¥{{formatAmount(item.amount)}}</text></uni-td>
            <uni-td align="left">
              <view v-if="item.user_coupon_id">
                <view class="coupon-name">{{ couponNameMap[item.user_coupon_id] || item.coupon_id || '已用优惠券' }}</view>
                <view class="coupon-id">{{ item.user_coupon_id }}</view>
              </view>
              <text v-else>-</text>
            </uni-td>
            <uni-td align="center">{{item.platform_fee != null ? '¥' + formatAmount(item.platform_fee) : '-'}}</uni-td>
            <uni-td align="center">{{item.teacher_income != null ? '¥' + formatAmount(item.teacher_income) : '-'}}</uni-td>
            <uni-td align="center">{{options.deposit_status_valuetotext[item.deposit_status]}}</uni-td>
            <uni-td align="center">{{options.status_valuetotext[item.status]}}</uni-td>
            <uni-td align="center">
              <view class="uni-group">
                <button @click="navigateTo('./detail?id='+item._id, false)" class="uni-button" size="mini" type="default">详情</button>
                <button @click="navigateTo('./edit?id='+item._id, false)" class="uni-button" size="mini" type="primary">修改</button>
                <button @click="confirmDelete(item._id)" class="uni-button" size="mini" type="warn" v-if="$canDeleteData()">删除</button>
              </view>
            </uni-td>
          </uni-tr>
        </uni-table>
        <view class="uni-pagination-box">
          <uni-pagination show-icon :page-size="pagination.size" v-model="pagination.current" :total="pagination.count" @change="onPageChanged" />
        </view>
      </unicloud-db>
    </view>
  </view>
</template>

<script>
  
import { requireDeleteAccess } from '@/js_sdk/utils/requireAuditAccess.js'
import { enumConverter, filterToWhere } from '../../js_sdk/validator/payment-orders.js';
  import { resolveUserIdsByKeyword, pushUserIdMatchConditions } from '../../js_sdk/utils/userSearch.js';

  const db = uniCloud.database()
  // 表查询配置
  const dbOrderBy = '' // 排序字段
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
        collectionList: "payment-orders",
        query: '',
        nameSearchUserIds: [],
        where: '',
        orderby: dbOrderBy,
        orderByFieldName: "",
        selectedIndexs: [],
        options: {
          pageSize,
          pageCurrent,
          filterData: {
            "order_type_localdata": [
              {
                "value": "course_fee",
                "text": "课程费"
              },
              {
                "value": "deposit",
                "text": "教师信息费"
              },
              {
                "value": "teacher_deposit",
                "text": "教师保证金"
              }
            ],
            "deposit_status_localdata": [
              {
                "value": "pending",
                "text": "待支付"
              },
              {
                "value": "paid",
                "text": "已支付"
              },
              {
                "value": "refunded",
                "text": "已退回"
              },
              {
                "value": "forfeited",
                "text": "已扣收"
              }
            ],
            "status_localdata": [
              {
                "value": "pending",
                "text": "待支付"
              },
              {
                "value": "unpaid",
                "text": "待支付"
              },
              {
                "value": "paid",
                "text": "已支付"
              },
              {
                "value": "success",
                "text": "已支付"
              },
              {
                "value": "refunding",
                "text": "退款中"
              },
              {
                "value": "refunded",
                "text": "已退款"
              },
              {
                "value": "settled",
                "text": "已结算"
              },
              {
                "value": "cancelled",
                "text": "已取消"
              },
              {
                "value": "failed",
                "text": "支付失败"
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
          "filename": "payment-orders.xls",
          "type": "xls",
          "fields": {
            "order_no": "order_no",
            "appointment_id": "appointment_id",
            "parent_id": "parent_id",
            "teacher_id": "teacher_id",
            "order_type": "order_type",
            "amount": "实付金额",
            "original_amount": "原价",
            "discount_amount": "优惠金额",
            "user_coupon_id": "用户优惠券记录",
            "platform_fee": "platform_fee",
            "teacher_income": "teacher_income",
            "deposit_status": "deposit_status",
            "status": "status"
          }
        },
        exportExcelData: [],
        teacherNameMap: {},
        couponNameMap: {}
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
        this.teacherNameMap = {}
        this.couponNameMap = {}
        const ids = [...new Set((data || []).map(d => d.teacher_id).filter(Boolean))]
        if (ids.length) {
          try {
            const res = await db.collection('teacher-profiles').where({ teacher_id: db.command.in(ids) }).field('teacher_id,display_name').get()
            const list = res.result?.data || res.data || []
            list.forEach(p => { this.teacherNameMap[p.teacher_id] = p.display_name || p.teacher_id })
          } catch (e) { console.error('fetch teacher names', e) }
        }
        const userCouponIds = [...new Set((data || []).map(d => d.user_coupon_id).filter(Boolean))]
        if (userCouponIds.length) {
          try {
            const userCouponRes = await db.collection('user-coupons')
              .where({ _id: db.command.in(userCouponIds) })
              .field('_id,coupon_id')
              .get()
            const userCoupons = userCouponRes.result?.data || userCouponRes.data || []
            const couponIds = [...new Set(userCoupons.map(item => item.coupon_id).filter(Boolean))]
            let couponTplMap = {}
            if (couponIds.length) {
              const couponRes = await db.collection('coupons')
                .where({ _id: db.command.in(couponIds) })
                .field('_id,name')
                .get()
              const coupons = couponRes.result?.data || couponRes.data || []
              coupons.forEach(item => { couponTplMap[item._id] = item.name })
            }
            const map = {}
            userCoupons.forEach(item => {
              map[item._id] = couponTplMap[item.coupon_id] || item.coupon_id
            })
            this.couponNameMap = map
          } catch (e) {
            console.error('fetch coupon names', e)
          }
        }
      },
      formatAmount(value) {
        return Number(value || 0).toFixed(2)
      },
      formatOrderType(type) {
        const map = {
          course_fee: '课程费',
          deposit: '教师信息费',
          trial: '试课',
          regular: '正式课程',
          teacher_deposit: '教师保证金'
        }
        return map[type] || type || '-'
      },
      getWhere() {
        const query = this.query.trim()
        if (!query) return ''
        const queryRe = new RegExp(query, 'i')
        const orParts = [
          { _id: query },
          { order_no: query },
          { order_no: queryRe },
          { parent_id: query },
          { payer_id: query },
          { teacher_id: query },
          { appointment_id: query }
        ]
        pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['parent_id', 'payer_id', 'teacher_id'])
        return db.command.or(orParts)
      },
      async search() {
        const query = this.query.trim()
        this.nameSearchUserIds = query ? await resolveUserIdsByKeyword(query) : []
        this.where = this.getWhere()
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
        if (!requireDeleteAccess(this)) return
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
        if (!requireDeleteAccess(this)) return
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
      }
    }
  }
</script>

<style scoped>
  .name-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .name-cell .name { font-weight: 500; color: #333; }
  .name-cell .id { font-size: 11px; color: #999; word-break: break-all; }
  .discount { color: #ff6b01; font-weight: 600; }
  .pay-amount { color: #f56c6c; font-weight: 700; }
  .coupon-name { color: #333; font-size: 13px; line-height: 1.4; }
  .coupon-id { color: #999; font-size: 11px; margin-top: 4px; word-break: break-all; }
</style>
