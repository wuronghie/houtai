<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/评价ID/用户ID/预约ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="appointment_id,parent_id,teacher_id,rating,tags,content,is_satisfied,continue_cooperation,teacher_reply,teacher_reply_time,images" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange">
          <uni-tr>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'appointment_id')">appointment_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'parent_id')">parent_id</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_id')">教师</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'rating')">rating</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'tags')">tags</uni-th>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'content')" sortable @sort-change="sortChange($event, 'content')">content</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'is_satisfied')">is_satisfied</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'continue_cooperation')">continue_cooperation</uni-th>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'teacher_reply')" sortable @sort-change="sortChange($event, 'teacher_reply')">teacher_reply</uni-th>
            <uni-th align="center" filter-type="timestamp" @filter-change="filterChange($event, 'teacher_reply_time')" sortable @sort-change="sortChange($event, 'teacher_reply_time')">teacher_reply_time</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'images')">images</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center">{{item.appointment_id}}</uni-td>
            <uni-td align="center">{{item.parent_id}}</uni-td>
            <uni-td align="center">
              <view class="name-cell"><text class="name">{{ teacherNameMap[item.teacher_id] || '-' }}</text><text class="id">ID：{{ item.teacher_id }}</text></view>
            </uni-td>
            <uni-td align="center">{{item.rating}}</uni-td>
            <uni-td align="center">{{item.tags}}</uni-td>
            <uni-td align="center">{{item.content}}</uni-td>
            <uni-td align="center">{{item.is_satisfied == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">{{item.continue_cooperation == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">{{item.teacher_reply}}</uni-td>
            <uni-td align="center">
              <uni-dateformat :threshold="[0, 0]" :date="item.teacher_reply_time"></uni-dateformat>
            </uni-td>
            <uni-td align="center">{{item.images}}</uni-td>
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
import { enumConverter, filterToWhere } from '../../js_sdk/validator/reviews.js';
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
        collectionList: "reviews",
        query: '',
        nameSearchUserIds: [],
        where: '',
        orderby: dbOrderBy,
        orderByFieldName: "",
        selectedIndexs: [],
        options: {
          pageSize,
          pageCurrent,
          filterData: {},
          ...enumConverter
        },
        imageStyles: {
          width: 64,
          height: 64
        },
        exportExcel: {
          "filename": "reviews.xls",
          "type": "xls",
          "fields": {
            "appointment_id": "appointment_id",
            "parent_id": "parent_id",
            "teacher_id": "teacher_id",
            "rating": "rating",
            "tags": "tags",
            "content": "content",
            "is_satisfied": "is_satisfied",
            "continue_cooperation": "continue_cooperation",
            "teacher_reply": "teacher_reply",
            "teacher_reply_time": "teacher_reply_time",
            "images": "images"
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
        if (!query) return ''
        const orParts = [
          { _id: query },
          { appointment_id: query },
          { parent_id: query },
          { teacher_id: query }
        ]
        pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['parent_id', 'teacher_id'])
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
</style>
