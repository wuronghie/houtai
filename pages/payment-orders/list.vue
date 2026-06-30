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
      <unicloud-db ref="udb" :collection="collectionList" field="order_no,appointment_id,parent_id,teacher_id,order_type,amount,platform_fee_rate,platform_fee,teacher_income,deposit_status,status" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange">
          <uni-tr>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'order_no')" sortable @sort-change="sortChange($event, 'order_no')">order_no</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'appointment_id')">appointment_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'parent_id')">parent_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_id')">教师</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.order_type_localdata" @filter-change="filterChange($event, 'order_type')">order_type</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'amount')">amount</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'platform_fee_rate')">platform_fee_rate</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'platform_fee')">platform_fee</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_income')">teacher_income</uni-th>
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
            <uni-td align="center">{{options.order_type_valuetotext[item.order_type]}}</uni-td>
            <uni-td align="center">{{item.amount}}</uni-td>
            <uni-td align="center">{{item.platform_fee_rate}}</uni-td>
            <uni-td align="center">{{item.platform_fee}}</uni-td>
            <uni-td align="center">{{item.teacher_income}}</uni-td>
            <uni-td align="center">{{options.deposit_status_valuetotext[item.deposit_status]}}</uni-td>
            <uni-td align="center">{{options.status_valuetotext[item.status]}}</uni-td>
            <uni-td align="center">
              <view class="uni-group">
                <button @click="navigateTo('./detail?id='+item._id, false)" class="uni-button" size="mini" type="default">详情</button>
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
  import { enumConverter, filterToWhere } from '../../js_sdk/validator/payment-orders.js';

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
        collectionList: "payment-orders",
        query: '',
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
                "value": "trial",
                "text": "trial"
              },
              {
                "value": "regular",
                "text": "regular"
              },
              {
                "value": "teacher_deposit",
                "text": "teacher_deposit"
              }
            ],
            "deposit_status_localdata": [
              {
                "value": "unpaid",
                "text": "unpaid"
              },
              {
                "value": "paid",
                "text": "paid"
              },
              {
                "value": "refunded",
                "text": "refunded"
              },
              {
                "value": "forfeited",
                "text": "forfeited"
              }
            ],
            "status_localdata": [
              {
                "value": "unpaid",
                "text": "unpaid"
              },
              {
                "value": "paid",
                "text": "paid"
              },
              {
                "value": "refunding",
                "text": "refunding"
              },
              {
                "value": "refunded",
                "text": "refunded"
              },
              {
                "value": "settled",
                "text": "settled"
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
            "amount": "amount",
            "platform_fee_rate": "platform_fee_rate",
            "platform_fee": "platform_fee",
            "teacher_income": "teacher_income",
            "deposit_status": "deposit_status",
            "status": "status"
          }
        },
        exportExcelData: [],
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
        this.teacherNameMap = {}
        const ids = [...new Set((data || []).map(d => d.teacher_id).filter(Boolean))]
        if (ids.length) {
          try {
            const res = await db.collection('teacher-profiles').where({ teacher_id: db.command.in(ids) }).field('teacher_id,display_name').get()
            const list = res.result?.data || res.data || []
            list.forEach(p => { this.teacherNameMap[p.teacher_id] = p.display_name || p.teacher_id })
          } catch (e) { console.error('fetch teacher names', e) }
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
      }
    }
  }
</script>

<style scoped>
  .name-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .name-cell .name { font-weight: 500; color: #333; }
  .name-cell .id { font-size: 11px; color: #999; word-break: break-all; }
</style>
