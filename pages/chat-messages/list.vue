<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/消息ID/会话ID/用户ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="conversation_id,sender_id,sender_role,receiver_id,message_type,content,is_read,send_status" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange">
          <uni-tr>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'conversation_id')">会话ID</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'sender_id')">发送者</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.sender_role_localdata" @filter-change="filterChange($event, 'sender_role')">发送者角色</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'receiver_id')">接收者</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.message_type_localdata" @filter-change="filterChange($event, 'message_type')">消息类型</uni-th>
            <uni-th align="center" style="min-width:120px;">消息内容</uni-th>
            <uni-th align="center" sortable @sort-change="sortChange($event, 'is_read')">已读</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.send_status_localdata" @filter-change="filterChange($event, 'send_status')">发送状态</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center" style="font-size:12px;word-break:break-all;">{{item.conversation_id}}</uni-td>
            <uni-td align="center">
              <view class="name-cell">
                <text class="name">{{ userDisplayNameMap[item.sender_id] || '-' }}</text>
                <text class="id">ID：{{ item.sender_id }}</text>
              </view>
            </uni-td>
            <uni-td align="center">{{ item.sender_role === 'teacher' ? '教师' : item.sender_role === 'parent' ? '家长' : (options.sender_role_valuetotext[item.sender_role] || item.sender_role) }}</uni-td>
            <uni-td align="center">
              <view class="name-cell">
                <text class="name">{{ userDisplayNameMap[item.receiver_id] || '-' }}</text>
                <text class="id">ID：{{ item.receiver_id }}</text>
              </view>
            </uni-td>
            <uni-td align="center">{{ options.message_type_valuetotext[item.message_type] || item.message_type }}</uni-td>
            <uni-td align="left" class="content-cell">
              <text class="content-preview">{{ getMessageContentPreview(item) }}</text>
            </uni-td>
            <uni-td align="center">{{item.is_read == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">{{options.send_status_valuetotext[item.send_status]}}</uni-td>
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
import { enumConverter, filterToWhere } from '../../js_sdk/validator/chat-messages.js';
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
        collectionList: "chat-messages",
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
            "sender_role_localdata": [
              {
                "value": "parent",
                "text": "parent"
              },
              {
                "value": "teacher",
                "text": "teacher"
              }
            ],
            "message_type_localdata": [
              {
                "value": "text",
                "text": "text"
              },
              {
                "value": "image",
                "text": "image"
              },
              {
                "value": "voice",
                "text": "voice"
              },
              {
                "value": "location",
                "text": "location"
              },
              {
                "value": "card",
                "text": "card"
              }
            ],
            "send_status_localdata": [
              {
                "value": "sending",
                "text": "sending"
              },
              {
                "value": "sent",
                "text": "sent"
              },
              {
                "value": "failed",
                "text": "failed"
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
          "filename": "chat-messages.xls",
          "type": "xls",
          "fields": {
            "conversation_id": "conversation_id",
            "sender_id": "sender_id",
            "sender_role": "sender_role",
            "receiver_id": "receiver_id",
            "message_type": "message_type",
            "is_read": "is_read",
            "send_status": "send_status"
          }
        },
        exportExcelData: [],
        userDisplayNameMap: {}
      }
    },
    onLoad(options) {
      this._filter = {}
      this.routeWhere = null
      if (options.conversation_id) {
        this.routeWhere = { conversation_id: options.conversation_id }
        this.where = this.routeWhere
      }
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      getMessageContentPreview(item) {
        if (!item) return '-'
        const type = item.message_type
        const content = item.content
        if (content == null) return '-'
        if (typeof content === 'string') {
          return content.length > 80 ? content.slice(0, 80) + '…' : content
        }
        if (typeof content !== 'object') return '-'
        if (type === 'text' && content.text) {
          const t = String(content.text)
          return t.length > 80 ? t.slice(0, 80) + '…' : t
        }
        if (type === 'image') return '[图片]'
        if (type === 'voice') return '[语音]'
        if (type === 'location') return content.address ? `[位置] ${content.address}` : '[位置]'
        if (type === 'card') return content.title ? `[卡片] ${content.title}` : '[卡片]'
        if (content.text) return String(content.text).slice(0, 80) + (String(content.text).length > 80 ? '…' : '')
        return '-'
      },
      async onqueryload(data) {
        this.exportExcelData = data || []
        this.userDisplayNameMap = {}
        const ids = [...new Set([...(data || []).map(d => d.sender_id), ...(data || []).map(d => d.receiver_id)].filter(Boolean))]
        if (!ids.length) return
        const dbCmd = db.command
        try {
          const map = {}
          const [profileRes, userRes] = await Promise.all([
            db.collection('teacher-profiles').where({ teacher_id: dbCmd.in(ids) }).field('teacher_id,display_name').get(),
            db.collection('uni-id-users').where({ _id: dbCmd.in(ids) }).field('_id,nickname,username').get()
          ])
          const profiles = profileRes.result?.data || profileRes.data || []
          const users = userRes.result?.data || userRes.data || []
          profiles.forEach(p => { map[p.teacher_id] = p.display_name || p.teacher_id })
          users.forEach(u => {
            const name = u.nickname || u.username || u._id
            if (!map[u._id]) map[u._id] = name
          })
          this.userDisplayNameMap = { ...map }
        } catch (e) {
          console.error('fetch chat user names', e)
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
            { conversation_id: query },
            { sender_id: query },
            { receiver_id: query }
          ]
          pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['sender_id', 'receiver_id'])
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
      }
    }
  }
</script>

<style scoped>
  .name-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .name-cell .name { font-weight: 500; color: #333; }
  .name-cell .id { font-size: 11px; color: #999; word-break: break-all; }
  .content-cell { max-width: 200px; word-break: break-all; }
  .content-preview { font-size: 12px; color: #555; line-height: 1.4; display: block; }
</style>
