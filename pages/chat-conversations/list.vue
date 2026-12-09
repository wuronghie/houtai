<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/会话ID/用户ID/预约ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="appointment_id,parent_id,teacher_id,chat_enabled,teacher_deposit_paid,status" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange">
          <uni-tr>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'appointment_id')">预约ID</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'parent_id')">家长</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_id')">教师</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'chat_enabled')">聊天开启</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'teacher_deposit_paid')">教师信息费</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata" @filter-change="filterChange($event, 'status')">状态</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center" style="font-size:12px;word-break:break-all;">{{item.appointment_id}}</uni-td>
            <uni-td align="center">
              <view class="name-cell">
                <text class="name">{{ parentNameMap[item.parent_id] || '-' }}</text>
                <text class="id">ID：{{ item.parent_id }}</text>
              </view>
            </uni-td>
            <uni-td align="center">
              <view class="name-cell">
                <text class="name">{{ teacherNameMap[item.teacher_id] || '-' }}</text>
                <text class="id">ID：{{ item.teacher_id }}</text>
              </view>
            </uni-td>
            <uni-td align="center">{{item.chat_enabled == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">{{item.teacher_deposit_paid == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">{{options.status_valuetotext[item.status] || item.status}}</uni-td>
            <uni-td align="center">
              <view class="uni-group" style="flex-wrap:wrap;gap:4px;">
                <button @click="goMessages(item._id)" class="uni-button" size="mini" type="primary">查看消息</button>
                <button @click="navigateTo('./edit?id='+item._id, false)" class="uni-button" size="mini" type="default">修改</button>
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
import { enumConverter, filterToWhere } from '../../js_sdk/validator/chat-conversations.js';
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
        collectionList: "chat-conversations",
        query: '',
        nameSearchUserIds: [],
        routeWhere: null,
        where: '',
        orderby: dbOrderBy,
        orderByFieldName: "",
        selectedIndexs: [],
        options: {
          pageSize,
          pageCurrent,
          filterData: {
            "status_localdata": [
              {
                "value": "active",
                "text": "active"
              },
              {
                "value": "archived",
                "text": "archived"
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
          "filename": "chat-conversations.xls",
          "type": "xls",
          "fields": {
            "appointment_id": "appointment_id",
            "parent_id": "parent_id",
            "teacher_id": "teacher_id",
            "chat_enabled": "chat_enabled",
            "teacher_deposit_paid": "teacher_deposit_paid",
            "status": "status"
          }
        },
        exportExcelData: [],
        parentNameMap: {},
        teacherNameMap: {}
      }
    },
    onLoad(options) {
      this._filter = {}
      this.routeWhere = null
      if (options.appointment_id) {
        this.routeWhere = { appointment_id: options.appointment_id }
        this.where = this.routeWhere
      }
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
              if (parentIds.includes(u._id)) this.parentNameMap[u._id] = this.parentNameMap[u._id] || name
              if (teacherIds.includes(u._id) && !this.teacherNameMap[u._id]) this.teacherNameMap[u._id] = name
            })
          }
        } catch (e) {
          console.error('fetch names', e)
        }
      },
      getWhere() {
        const dbCmd = db.command
        const parts = []
        if (this.routeWhere) parts.push(this.routeWhere)
        const query = this.query.trim()
        if (query) {
          const orParts = [
            { _id: query },
            { appointment_id: query },
            { parent_id: query },
            { teacher_id: query }
          ]
          pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['parent_id', 'teacher_id'])
          parts.push(dbCmd.or(orParts))
        }
        if (!parts.length) return ''
        if (parts.length === 1) return parts[0]
        return dbCmd.and(parts)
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
      },
      goMessages(conversationId) {
        if (!conversationId) return
        uni.navigateTo({ url: '/pages/chat-conversations/messages?conversation_id=' + conversationId })
      }
    }
  }
</script>

<style scoped>
  .name-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .name-cell .name { font-weight: 500; color: #333; }
  .name-cell .id { font-size: 11px; color: #999; word-break: break-all; }
</style>
