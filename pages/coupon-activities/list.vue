<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title">优惠活动配置</view>
        <view class="uni-sub-title">配置登录送券、邀请送券、限时抢券等活动</view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="按活动名称搜索" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增活动</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable">批量删除</button>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db
        ref="udb"
        collection="coupon-activities"
        field="_id,name,type,coupon_id,target_role,status,start_time,end_time,total_stock,per_user_limit,remark"
        :where="where"
        page-data="replace"
        :orderby="orderby"
        :getcount="true"
        :page-size="options.pageSize"
        :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}"
        :options="options"
        loadtime="manual"
        @load="onqueryload"
      >
        <uni-table
          ref="table"
          :loading="loading"
          :emptyText="error.message || '没有更多数据'"
          border
          stripe
          type="selection"
          @selection-change="selectionChange"
        >
          <uni-tr>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'name')" sortable @sort-change="sortChange($event, 'name')">活动名称</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.type_localdata" @filter-change="filterChange($event, 'type')">活动类型</uni-th>
            <uni-th align="center">优惠券</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.target_role_localdata" @filter-change="filterChange($event, 'target_role')">参与角色</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata" @filter-change="filterChange($event, 'status')">状态</uni-th>
            <uni-th align="center">活动时间</uni-th>
            <uni-th align="center">数量限制</uni-th>
            <uni-th align="center">发放情况</uni-th>
            <uni-th align="center">说明</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center">{{item.name}}</uni-td>
            <uni-td align="center">
              <text v-if="item.type === 'login_reward'">登录送券</text>
              <text v-else-if="item.type === 'invite_reward'">邀请送券</text>
              <text v-else-if="item.type === 'flash_sale'">限时抢券</text>
              <text v-else>{{item.type}}</text>
            </uni-td>
            <uni-td align="center">
              <view class="coupon-name">{{ activityCouponNameMap[item.coupon_id] || '-' }}</view>
              <view class="coupon-id">ID：{{ item.coupon_id }}</view>
            </uni-td>
            <uni-td align="center">
              <text v-if="item.target_role === 'parent'">家长</text>
              <text v-else-if="item.target_role === 'teacher'">教师</text>
              <text v-else>全部</text>
            </uni-td>
            <uni-td align="center">
              <text :style="{color: item.status === 'active' ? '#52c41a' : '#999'}">
                {{item.status === 'active' ? '启用' : '停用'}}
              </text>
            </uni-td>
            <uni-td align="center">
              {{formatDate(item.start_time)}} ~ {{formatDate(item.end_time)}}
            </uni-td>
            <uni-td align="center">
              <view>总量：{{item.total_stock < 0 ? '不限' : item.total_stock}}</view>
              <view>每人限领：{{item.per_user_limit === 0 ? '不限' : item.per_user_limit}}</view>
            </uni-td>
            <uni-td align="center">
              <text class="stat-txt">已发放 <text class="stat-num">{{ activityStatsMap[item._id] ? activityStatsMap[item._id].issued : 0 }}</text></text>
              <text class="stat-txt"> / 已使用 <text class="stat-num used">{{ activityStatsMap[item._id] ? activityStatsMap[item._id].used : 0 }}</text></text>
            </uni-td>
            <uni-td align="center">{{item.remark}}</uni-td>
            <uni-td align="center">
              <view class="uni-group">
                <button @click="navigateTo('./edit?id='+item._id, false)" class="uni-button" size="mini" type="primary">修改</button>
                <button @click="confirmDelete(item._id)" class="uni-button" size="mini" type="warn">删除</button>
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
  import { enumConverter, filterToWhere } from '../../js_sdk/validator/coupon-activities.js';

  const db = uniCloud.database()
  const dbOrderBy = 'create_time desc' // 排序字段
  const dbSearchFields = ['name', 'remark'] // 支持模糊搜索的字段
  const pageSize = 20
  const pageCurrent = 1

  const orderByMapping = {
    "ascending": "asc",
    "descending": "desc"
  }

  export default {
    data() {
      return {
        collectionList: "coupon-activities",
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
              { "value": "login_reward", "text": "登录送券" },
              { "value": "invite_reward", "text": "邀请送券" },
              { "value": "flash_sale", "text": "限时抢券" }
            ],
            "target_role_localdata": [
              { "value": "parent", "text": "家长" },
              { "value": "teacher", "text": "教师" },
              { "value": "all", "text": "全部" }
            ],
            "status_localdata": [
              { "value": "active", "text": "启用" },
              { "value": "inactive", "text": "停用" }
            ]
          },
          ...enumConverter
        },
        exportExcelData: [],
        activityCouponNameMap: {},
        activityStatsMap: {}
      }
    },
    onLoad() {
      this._filter = {}
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      formatDate(ts) {
        if (!ts) return '--'
        try {
          const d = new Date(ts)
          const y = d.getFullYear()
          const m = String(d.getMonth() + 1).padStart(2, '0')
          const day = String(d.getDate()).padStart(2, '0')
          return `${y}-${m}-${day}`
        } catch (e) {
          return '--'
        }
      },
      async onqueryload(data) {
        this.exportExcelData = data || []
        this.activityCouponNameMap = {}
        this.activityStatsMap = {}
        const activityIds = [...new Set((data || []).map(d => d._id).filter(Boolean))]
        const couponIds = [...new Set((data || []).map(d => d.coupon_id).filter(Boolean))]
        const dbCmd = db.command
        try {
          if (couponIds.length) {
            const cr = await db.collection('coupons').where({ _id: dbCmd.in(couponIds) }).field('_id,name').get()
            const cList = cr.result?.data || cr.data || []
            cList.forEach(c => { this.activityCouponNameMap[c._id] = c.name })
          }
          if (activityIds.length) {
            const ur = await db.collection('user-coupons').where({ activity_id: dbCmd.in(activityIds) }).field('activity_id,status').get()
            const uList = ur.result?.data || ur.data || []
            activityIds.forEach(id => { this.activityStatsMap[id] = { issued: 0, used: 0 } })
            uList.forEach(item => {
              if (this.activityStatsMap[item.activity_id]) {
                this.activityStatsMap[item.activity_id].issued += 1
                if (item.status === 'used') this.activityStatsMap[item.activity_id].used += 1
              }
            })
            this.activityStatsMap = { ...this.activityStatsMap }
          }
        } catch (e) {
          console.error('activity stats', e)
        }
      },
      getWhere() {
        const query = this.query.trim()
        if (!query) {
          return this.buildFilterWhere()
        }
        const queryRe = new RegExp(query, 'i')
        const searchWhere = dbSearchFields.map(name => queryRe + '.test(' + name + ')').join(' || ')
        const filterWhere = this.buildFilterWhere()
        if (filterWhere) {
          return `(${searchWhere}) && (${filterWhere})`
        }
        return searchWhere
      },
      buildFilterWhere() {
        return filterToWhere(this._filter, db.command)
      },
      search() {
        const newWhere = this.getWhere()
        this.where = newWhere
        this.$nextTick(() => {
          this.loadData()
        })
      },
      loadData(clear = true) {
        this.$refs.udb.loadData({ clear })
      },
      onPageChanged(e) {
        this.selectedIndexs.length = 0
        this.$refs.table.clearSelection()
        this.$refs.udb.loadData({ current: e.current })
      },
      navigateTo(url, clear) {
        uni.navigateTo({
          url,
          events: {
            refreshData: () => {
              this.loadData(clear)
            }
          }
        })
      },
      selectedItems() {
        const dataList = this.$refs.udb.dataList
        return this.selectedIndexs.map(i => dataList[i]._id)
      },
      delTable() {
        this.$refs.udb.remove(this.selectedItems(), {
          success: (res) => {
            this.$refs.table.clearSelection()
          }
        })
      },
      selectionChange(e) {
        this.selectedIndexs = e.detail.index
      },
      confirmDelete(id) {
        this.$refs.udb.remove(id, {
          success: (res) => {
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
        const where = filterToWhere(this._filter, db.command)
        this.where = where
        this.$nextTick(() => {
          this.$refs.udb.loadData()
        })
      }
    }
  }
</script>

<style scoped>
  .coupon-name { font-weight: 500; color: #333; }
  .coupon-id { font-size: 11px; color: #999; margin-top: 2px; word-break: break-all; }
  .stat-txt { font-size: 12px; color: #666; }
  .stat-num { font-weight: 600; color: #1890ff; }
  .stat-num.used { color: #52c41a; }
</style>
