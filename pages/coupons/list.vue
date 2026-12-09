<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title">优惠券模板</view>
        <view class="uni-sub-title">配置各类活动优惠规则</view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="按名称搜索" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db
        ref="udb"
        collection="coupons"
        field="_id,name,description,type,amount,discount,min_spend,valid_from,valid_to,target_role,status"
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
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'name')" sortable @sort-change="sortChange($event, 'name')">名称</uni-th>
            <uni-th align="center">说明</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.type_localdata" @filter-change="filterChange($event, 'type')">类型</uni-th>
            <uni-th align="center">金额/折扣</uni-th>
            <uni-th align="center">使用门槛</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.target_role_localdata" @filter-change="filterChange($event, 'target_role')">适用角色</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata" @filter-change="filterChange($event, 'status')">状态</uni-th>
            <uni-th align="center">有效期</uni-th>
            <uni-th align="center">已发放</uni-th>
            <uni-th align="center">已使用</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center">{{item.name}}</uni-td>
            <uni-td align="center">{{item.description}}</uni-td>
            <uni-td align="center">{{item.type === 'amount' ? '满减' : '折扣'}}</uni-td>
            <uni-td align="center">
              <text v-if="item.type === 'amount'">减 ¥{{formatAmount(item.amount)}}</text>
              <text v-else>{{formatDiscount(item.discount)}}</text>
            </uni-td>
            <uni-td align="center">
              <text v-if="item.min_spend && item.min_spend > 0">满 ¥{{formatAmount(item.min_spend)}} 可用</text>
              <text v-else>无门槛</text>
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
              {{formatDate(item.valid_from)}} ~ {{formatDate(item.valid_to)}}
            </uni-td>
            <uni-td align="center">
              <text class="stat-num">{{ couponStatsMap[item._id] ? couponStatsMap[item._id].issued : 0 }}</text>
            </uni-td>
            <uni-td align="center">
              <text class="stat-num used">{{ couponStatsMap[item._id] ? couponStatsMap[item._id].used : 0 }}</text>
            </uni-td>
            <uni-td align="center">
              <view class="uni-group">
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
import { enumConverter, filterToWhere } from '../../js_sdk/validator/coupons.js';

  const db = uniCloud.database()
  const dbOrderBy = '' // 排序字段
  const dbSearchFields = ['name', 'description'] // 支持模糊搜索的字段
  const pageSize = 20
  const pageCurrent = 1

  const orderByMapping = {
    "ascending": "asc",
    "descending": "desc"
  }

  export default {
    data() {
      return {
        collectionList: "coupons",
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
              { "value": "amount", "text": "满减金额" },
              { "value": "discount", "text": "折扣" }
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
        selectedCoupons: [],
        exportExcelData: [],
        couponStatsMap: {}
      }
    },
    onLoad() {
      this._filter = {}
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      formatAmount(v) {
        const n = Number(v || 0)
        return n.toFixed(2)
      },
      formatDiscount(v) {
        const n = Number(v || 0)
        if (!n) return '--'
        return (n * 10).toFixed(1) + ' 折'
      },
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
        this.couponStatsMap = {}
        const couponIds = [...new Set((data || []).map(d => d._id).filter(Boolean))]
        if (couponIds.length) {
          try {
            const res = await db.collection('user-coupons')
              .where({ coupon_id: db.command.in(couponIds) })
              .field('coupon_id,status')
              .get()
            const list = res.result?.data || res.data || []
            const map = {}
            couponIds.forEach(id => { map[id] = { issued: 0, used: 0 } })
            list.forEach(item => {
              if (map[item.coupon_id]) {
                map[item.coupon_id].issued += 1
                if (item.status === 'used') map[item.coupon_id].used += 1
              }
            })
            this.couponStatsMap = { ...map }
          } catch (e) {
            console.error('coupon stats', e)
          }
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
        if (!requireDeleteAccess(this)) return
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
        if (!requireDeleteAccess(this)) return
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
  .stat-num { font-weight: 600; color: #1890ff; }
  .stat-num.used { color: #52c41a; }
</style>
