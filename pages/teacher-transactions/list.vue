<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title">教师流水</view>
        <view class="uni-sub-title" v-if="teacherId">教师：{{ teacherName || '加载中...' }}（ID：{{ teacherId }}）</view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/教师ID/预约ID/流水ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="goBack" v-if="teacherId">返回钱包列表</button>
        <button class="uni-button" type="default" size="mini" @click="goWalletList" v-if="!teacherId">教师钱包</button>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="teacher_id,type,title,description,amount,status,source,appointment_id,create_time" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe>
          <uni-tr>
            <uni-th align="center">教师ID</uni-th>
            <uni-th align="center">类型</uni-th>
            <uni-th align="center">标题</uni-th>
            <uni-th align="center">金额</uni-th>
            <uni-th align="center">状态</uni-th>
            <uni-th align="center">来源</uni-th>
            <uni-th align="center">时间</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center" style="font-size:12px;word-break:break-all;">{{ item.teacher_id || '-' }}</uni-td>
            <uni-td align="center">{{ getTypeText(item.type) }}</uni-td>
            <uni-td align="left" style="font-size:12px;">{{ item.title || '-' }}</uni-td>
            <uni-td align="center" :style="{ color: (item.amount || 0) > 0 ? '#19be6b' : '#dd524d', fontWeight: 'bold' }">
              {{ (item.amount || 0) > 0 ? '+' : '' }}¥{{ Number(item.amount || 0).toFixed(2) }}
            </uni-td>
            <uni-td align="center">{{ item.status === 'completed' ? '已完成' : item.status === 'pending' ? '处理中' : '失败' }}</uni-td>
            <uni-td align="center" style="font-size:12px;">{{ item.source || '-' }}</uni-td>
            <uni-td align="center" style="font-size:12px;">{{ formatTime(item.create_time) }}</uni-td>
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
  import { resolveUserIdsByKeyword, pushUserIdMatchConditions } from '../../js_sdk/utils/userSearch.js';

  const db = uniCloud.database()

  export default {
    data() {
      return {
        collectionList: 'teacher-transactions',
        teacherId: '',
        teacherName: '',
        query: '',
        nameSearchUserIds: [],
        routeWhere: null,
        where: '',
        orderby: 'create_time desc',
        options: { pageSize: 20, pageCurrent: 1 }
      }
    },
    onLoad(options) {
      if (options.teacher_id) {
        this.teacherId = options.teacher_id
        this.routeWhere = { teacher_id: options.teacher_id }
        this.where = this.routeWhere
        this.loadTeacherName(options.teacher_id)
      }
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      onqueryload() {},
      getWhere() {
        const dbCmd = db.command
        const parts = []
        if (this.routeWhere) parts.push(this.routeWhere)
        const query = this.query.trim()
        if (query) {
          const orParts = [
            { _id: query },
            { teacher_id: query },
            { appointment_id: query }
          ]
          pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['teacher_id'])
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
        this.$refs.udb.loadData({ clear })
      },
      onPageChanged(e) {
        this.$refs.udb.loadData({ current: e.current })
      },
      async loadTeacherName(teacherId) {
        if (!teacherId) return
        try {
          const res = await db.collection('teacher-profiles').where({ teacher_id: teacherId }).field('display_name').limit(1).get()
          const list = res.result?.data || res.data || []
          this.teacherName = list[0] ? (list[0].display_name || teacherId) : teacherId
        } catch (e) {
          this.teacherName = teacherId
        }
      },
      goBack() {
        uni.navigateBack()
      },
      goWalletList() {
        uni.navigateTo({ url: '/pages/teacher-wallet/list' })
      },
      getTypeText(t) {
        const map = { income: '收入', withdraw: '提现', refund: '退款' }
        return map[t] || t || '-'
      },
      formatTime(v) {
        if (!v) return '-'
        const d = v.seconds ? new Date(v.seconds * 1000) : new Date(v)
        return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate() + ' ' + d.getHours().toString().padStart(2,'0') + ':' + d.getMinutes().toString().padStart(2,'0')
      }
    }
  }
</script>

<style>
</style>
