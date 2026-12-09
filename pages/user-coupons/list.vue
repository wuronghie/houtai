<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title">{{ pageTitle }}</view>
        <view class="uni-sub-title">{{ pageSubTitle }}</view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/用户ID/优惠券ID" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">发放优惠券</button>
        <button class="uni-button" type="primary" size="mini" @click="navigateTo('./batch')">批量发放</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
      </view>
    </view>
    <view class="filter-bar">
      <view
        v-for="item in quickFilters"
        :key="item.value"
        class="filter-chip"
        :class="{ on: quickFilter === item.value }"
        @click="setQuickFilter(item.value)"
      >{{ item.text }}</view>
      <view v-if="presetActivityId" class="filter-chip clear" @click="clearActivityFilter">清除活动筛选</view>
    </view>
    <view class="summary-bar" v-if="summary.total !== null">
      <view class="summary-item"><text class="label">共发放</text><text class="value">{{ summary.total }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">家长券</text><text class="value parent">{{ summary.parent }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">教师券</text><text class="value teacher">{{ summary.teacher }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">自动发放</text><text class="value">{{ summary.auto }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">邀请奖励</text><text class="value parent">{{ summary.invite }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">手动发放</text><text class="value teacher">{{ summary.manual }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">已使用</text><text class="value used">{{ summary.used }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">未使用</text><text class="value unused">{{ summary.unused }}</text><text class="unit">张</text></view>
      <view class="summary-item"><text class="label">已过期</text><text class="value expired">{{ summary.expired }}</text><text class="unit">张</text></view>
    </view>
    <view class="uni-container">
      <unicloud-db
        ref="udb"
        collection="user-coupons"
        field="_id,user_id,role,coupon_id,source,status,order_id,issue_time,use_time,remark,activity_id,invite_pair_key"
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
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'user_id')">用户</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.role_localdata" @filter-change="filterChange($event, 'role')">角色</uni-th>
            <uni-th align="center" filter-type="search" @filter-change="filterChange($event, 'coupon_id')">优惠券</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.source_localdata" @filter-change="filterChange($event, 'source')">来源</uni-th>
            <uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata" @filter-change="filterChange($event, 'status')">状态</uni-th>
            <uni-th align="center">邀请关系</uni-th>
            <uni-th align="center">订单ID</uni-th>
            <uni-th align="center">发放时间</uni-th>
            <uni-th align="center">使用时间</uni-th>
            <uni-th align="center">活动</uni-th>
            <uni-th align="center">备注</uni-th>
            <uni-th align="center">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="left">
              <view class="cell-main">{{ item.user_display || item.user_id }}</view>
              <view class="cell-sub">{{ item.user_id }}</view>
            </uni-td>
            <uni-td align="center">
              <uni-tag :type="item.role === 'parent' ? 'success' : 'primary'" size="small" :text="item.role === 'parent' ? '家长' : '教师'"></uni-tag>
            </uni-td>
            <uni-td align="left">
              <view class="cell-main">{{ item.coupon_name || item.coupon_id }}</view>
              <view class="cell-sub">{{ item.coupon_id }}</view>
            </uni-td>
            <uni-td align="center">
              <text>{{ sourceLabel(item) }}</text>
            </uni-td>
            <uni-td align="center">
              <text v-if="item.status === 'unused'" style="color:#52c41a;">未使用</text>
              <text v-else-if="item.status === 'used'" style="color:#1890ff;">已使用</text>
              <text v-else style="color:#999;">已过期</text>
            </uni-td>
            <uni-td align="left">
              <view v-if="item.invite_relation_text" class="cell-main">{{ item.invite_relation_text }}</view>
              <view v-if="item.invite_relation_subtext" class="cell-sub">{{ item.invite_relation_subtext }}</view>
              <view v-if="!item.invite_relation_text" class="cell-sub">-</view>
            </uni-td>
            <uni-td align="center">
              <template v-if="item.order_id">
                <text class="order-id">{{ item.order_id }}</text>
                <button class="link-btn" type="default" size="mini" @click="goOrder(item.order_id)">查看订单</button>
              </template>
              <text v-else>-</text>
            </uni-td>
            <uni-td align="center">{{formatDateTime(item.issue_time)}}</uni-td>
            <uni-td align="center">{{formatDateTime(item.use_time)}}</uni-td>
            <uni-td align="left">
              <view v-if="item.activity_name" class="cell-main">{{ item.activity_name }}</view>
              <view v-if="item.activity_type_text" class="cell-sub">{{ item.activity_type_text }}</view>
              <view v-if="!item.activity_name" class="cell-sub">{{ item.activity_id || '-' }}</view>
            </uni-td>
            <uni-td align="center">{{item.remark || '-'}}</uni-td>
            <uni-td align="center">
              <view class="uni-group">
                <button @click="navigateTo('./edit?id='+item._id, false)" class="uni-button" size="mini" type="primary">编辑</button>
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
import { enumConverter, filterToWhere } from '../../js_sdk/validator/user-coupons.js';
import { resolveUserIdsByKeyword, pushUserIdMatchConditions } from '../../js_sdk/utils/userSearch.js';
import { activityTypeText } from '../../js_sdk/utils/couponActivityTypes.js';

  const db = uniCloud.database()
  const dbCmd = db.command
  const dbOrderBy = 'issue_time desc'
  const pageSize = 20
  const pageCurrent = 1

  const orderByMapping = {
    "ascending": "asc",
    "descending": "desc"
  }

  export default {
    data() {
      return {
        collectionList: "user-coupons",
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
            "role_localdata": [
              { "value": "parent", "text": "家长" },
              { "value": "teacher", "text": "教师" }
            ],
            "source_localdata": [
              { "value": "system", "text": "系统" },
              { "value": "invite", "text": "邀请奖励" },
              { "value": "manual", "text": "手动发放" }
            ],
            "status_localdata": [
              { "value": "unused", "text": "未使用" },
              { "value": "used", "text": "已使用" },
              { "value": "expired", "text": "已过期" }
            ]
          },
          ...enumConverter
        },
        exportExcelData: [],
        summary: { total: null, parent: 0, teacher: 0, used: 0, unused: 0, expired: 0, auto: 0, invite: 0, manual: 0 },
        quickFilter: '',
        presetActivityId: '',
        presetActivityName: '',
        quickFilters: [
          { value: '', text: '全部' },
          { value: 'auto', text: '自动发放' },
          { value: 'system', text: '注册/登录送券' },
          { value: 'invite', text: '邀请奖励' },
          { value: 'manual', text: '手动发放' }
        ]
      }
    },
    computed: {
      pageTitle() {
        if (this.presetActivityId) return '活动发放记录'
        if (this.quickFilter === 'auto') return '自动发券记录'
        return '用户优惠券'
      },
      pageSubTitle() {
        if (this.presetActivityName) return `活动：${this.presetActivityName}`
        if (this.quickFilter === 'auto') return '首次注册、登录送券、邀请奖励及按活动自动/补发的全部记录'
        return '记录每一张已发放的优惠券，支持按来源筛选和批量发放'
      }
    },
    onLoad(e) {
      this._filter = {}
      if (e && e.activity_id) {
        this.presetActivityId = e.activity_id
        this.loadPresetActivity(e.activity_id)
      }
      if (e && e.auto === '1') {
        this.quickFilter = 'auto'
      } else if (e && e.source) {
        this.quickFilter = e.source
      }
    },
    onReady() {
      this.where = this.getWhere()
      this.$refs.udb.loadData()
      this.loadSummary()
    },
    methods: {
      getResultList(res) {
        if (res && Array.isArray(res.data)) return res.data
        if (res && res.result && Array.isArray(res.result.data)) return res.result.data
        return []
      },
      sourceLabel(item) {
        if (item.source === 'invite') return '邀请奖励'
        if (item.source === 'manual') return '手动发放'
        if (item.activity_type === 'register_reward') return '首次注册'
        if (item.activity_type === 'login_reward') return '登录送券'
        if (item.activity_type === 'invite_reward') return '邀请奖励'
        if (item.remark && item.remark.indexOf('首次注册') !== -1) return '首次注册'
        if (item.remark && item.remark.indexOf('登录送券') !== -1) return '登录送券'
        if (item.activity_id || item.source === 'system') return '系统自动'
        return '手动发放'
      },
      setQuickFilter(value) {
        this.quickFilter = value
        this.where = this.getWhere()
        this.$nextTick(() => {
          this.loadData()
          this.loadSummary()
        })
      },
      clearActivityFilter() {
        this.presetActivityId = ''
        this.presetActivityName = ''
        this.where = this.getWhere()
        this.$nextTick(() => {
          this.loadData()
          this.loadSummary()
        })
      },
      async loadPresetActivity(id) {
        try {
          const res = await db.collection('coupon-activities').doc(id).field('_id,name,type').get()
          const item = this.getResultList(res)[0]
          if (item) {
            this.presetActivityName = item.name + (item.type ? `（${activityTypeText(item.type)}）` : '')
          }
        } catch (e) {
          console.warn('[user-coupons.list] loadPresetActivity failed:', e)
        }
      },
      formatUserDisplay(user = {}) {
        if (!user) return '-'
        const parentInfo = user.parent_info || {}
        return parentInfo.real_name || user.nickname || user.username || user.mobile || '未命名用户'
      },
      formatDateTime(ts) {
        if (!ts) return '-'
        try {
          const d = new Date(ts)
          const y = d.getFullYear()
          const m = String(d.getMonth() + 1).padStart(2, '0')
          const day = String(d.getDate()).padStart(2, '0')
          const h = String(d.getHours()).padStart(2, '0')
          const mi = String(d.getMinutes()).padStart(2, '0')
          return `${y}-${m}-${day} ${h}:${mi}`
        } catch (e) {
          return '-'
        }
      },
      async loadSummary() {
        try {
          const baseWhere = this.getWhere()
          const scoped = (extra) => {
            if (baseWhere && typeof baseWhere === 'object' && Object.keys(baseWhere).length) {
              return db.collection('user-coupons').where(dbCmd.and([baseWhere, extra]))
            }
            return db.collection('user-coupons').where(extra)
          }
          const root = (baseWhere && typeof baseWhere === 'object' && Object.keys(baseWhere).length)
            ? db.collection('user-coupons').where(baseWhere)
            : db.collection('user-coupons')
          const [totalRes, parentRes, teacherRes, usedRes, unusedRes, expiredRes, systemRes, inviteRes, manualRes] = await Promise.all([
            root.count(),
            scoped({ role: 'parent' }).count(),
            scoped({ role: 'teacher' }).count(),
            scoped({ status: 'used' }).count(),
            scoped({ status: 'unused' }).count(),
            scoped({ status: 'expired' }).count(),
            scoped({ source: 'system' }).count(),
            scoped({ source: 'invite' }).count(),
            scoped({ source: 'manual' }).count()
          ])
          const pick = (res) => res.total ?? res.result?.total ?? 0
          this.summary = {
            total: pick(totalRes),
            parent: pick(parentRes),
            teacher: pick(teacherRes),
            used: pick(usedRes),
            unused: pick(unusedRes),
            expired: pick(expiredRes),
            auto: pick(systemRes) + pick(inviteRes),
            invite: pick(inviteRes),
            manual: pick(manualRes)
          }
        } catch (e) {
          console.error('load summary', e)
          this.summary = { total: 0, parent: 0, teacher: 0, used: 0, unused: 0, expired: 0, auto: 0, invite: 0, manual: 0 }
        }
      },
      goOrder(orderId) {
        if (!orderId) return
        uni.navigateTo({ url: '/pages/payment-orders/edit?id=' + orderId })
      },
      async onqueryload(data) {
        const userIds = Array.from(new Set(
          data
            .flatMap(item => {
              const ids = []
              if (item.user_id) ids.push(item.user_id)
              if (item.invite_pair_key && item.invite_pair_key.includes('_')) {
                ids.push(...item.invite_pair_key.split('_').filter(Boolean))
              }
              return ids
            })
            .filter(Boolean)
        ))
        const couponIds = Array.from(new Set(data.map(item => item.coupon_id).filter(Boolean)))
        const activityIds = Array.from(new Set(data.map(item => item.activity_id).filter(Boolean)))

        let userMap = {}
        let teacherProfileMap = {}
        let couponMap = {}
        let activityMap = {}
        if (userIds.length) {
          try {
            const res = await db.collection('uni-id-users')
              .where({
                _id: dbCmd.in(userIds)
              })
              .field('_id,nickname,username,mobile,parent_info')
              .get()
            this.getResultList(res).forEach(item => {
              userMap[item._id] = item
            })
          } catch (e) {
            console.error('[user-coupons.list] 查询用户信息失败:', e)
          }
        }
        const teacherIds = data
          .filter(item => item.role === 'teacher' && item.user_id)
          .map(item => item.user_id)
        if (teacherIds.length) {
          try {
            const res = await db.collection('teacher-profiles')
              .where({ teacher_id: dbCmd.in([...new Set(teacherIds)]) })
              .field('teacher_id,display_name,real_name')
              .get()
            this.getResultList(res).forEach(item => {
              teacherProfileMap[item.teacher_id] = item
            })
          } catch (e) {
            console.error('[user-coupons.list] 查询教师档案失败:', e)
          }
        }
        if (couponIds.length) {
          try {
            const res = await db.collection('coupons')
              .where({
                _id: dbCmd.in(couponIds)
              })
              .field('_id,name')
              .get()
            this.getResultList(res).forEach(item => {
              couponMap[item._id] = item
            })
          } catch (e) {
            console.error('[user-coupons.list] 查询优惠券信息失败:', e)
          }
        }

        if (activityIds.length) {
          try {
            const res = await db.collection('coupon-activities')
              .where({ _id: dbCmd.in(activityIds) })
              .field('_id,name,type')
              .get()
            this.getResultList(res).forEach(item => {
              activityMap[item._id] = item
            })
          } catch (e) {
            console.error('[user-coupons.list] 查询活动信息失败:', e)
          }
        }

        data.forEach(item => {
          const teacherProfile = teacherProfileMap[item.user_id]
          item.user_display = teacherProfile
            ? (teacherProfile.display_name || teacherProfile.real_name || item.user_id)
            : this.formatUserDisplay(userMap[item.user_id])
          item.coupon_name = couponMap[item.coupon_id] && couponMap[item.coupon_id].name
          const activity = activityMap[item.activity_id]
          item.activity_name = activity ? activity.name : ''
          item.activity_type = activity ? activity.type : ''
          item.activity_type_text = activity ? activityTypeText(activity.type) : ''
          item.invite_relation_text = ''
          item.invite_relation_subtext = ''
          if (item.source === 'invite' && item.invite_pair_key) {
            const [inviterId, inviteeId] = item.invite_pair_key.split('_')
            const inviterName = this.formatUserDisplay(userMap[inviterId])
            const inviteeName = this.formatUserDisplay(userMap[inviteeId])
            item.invite_relation_text = `${inviterName} 邀请 ${inviteeName}`
            item.invite_relation_subtext = `${inviterId} -> ${inviteeId}`
          }
        })
        this.exportExcelData = data
      },
      getWhere() {
        const dbCmdLocal = db.command
        const parts = []
        const query = this.query.trim()
        if (query) {
          const queryRe = new RegExp(query, 'i')
          const orParts = [
            { _id: query },
            { user_id: query },
            { coupon_id: query },
            { order_id: query },
            { activity_id: query },
            { invite_pair_key: queryRe }
          ]
          pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['user_id'])
          parts.push(dbCmdLocal.or(orParts))
        }
        const filterWhere = this.buildFilterWhere()
        if (filterWhere && typeof filterWhere === 'object' && Object.keys(filterWhere).length) {
          parts.push(filterWhere)
        }
        if (this.presetActivityId) {
          parts.push({ activity_id: this.presetActivityId })
        }
        if (this.quickFilter === 'auto') {
          parts.push(dbCmdLocal.or([
            { source: 'system' },
            { source: 'invite' }
          ]))
        } else if (this.quickFilter === 'system' || this.quickFilter === 'invite' || this.quickFilter === 'manual') {
          parts.push({ source: this.quickFilter })
        }
        if (!parts.length) return ''
        if (parts.length === 1) return parts[0]
        return dbCmdLocal.and(parts)
      },
      buildFilterWhere() {
        return filterToWhere(this._filter, db.command)
      },
      async search() {
        const query = this.query.trim()
        this.nameSearchUserIds = query ? await resolveUserIdsByKeyword(query, { includeTeacherProfiles: true }) : []
        this.where = this.getWhere()
        this.$nextTick(() => {
          this.loadData()
          this.loadSummary()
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
        const where = this.getWhere()
        this.where = where
        this.$nextTick(() => {
          this.$refs.udb.loadData()
          this.loadSummary()
        })
      }
    }
  }
</script>

<style scoped>
.summary-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  padding: 12px 16px;
  margin-bottom: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}
.summary-item { display: flex; align-items: baseline; gap: 6px; }
.summary-item .label { color: #666; font-size: 13px; }
.summary-item .value { font-weight: 600; font-size: 16px; color: #1890ff; }
.summary-item .value.parent { color: #52c41a; }
.summary-item .value.teacher { color: #722ed1; }
.summary-item .value.used { color: #52c41a; }
.summary-item .value.unused { color: #1890ff; }
.summary-item .value.expired { color: #999; }
.summary-item .unit { color: #999; font-size: 12px; }
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 16px 12px;
}
.filter-chip {
  padding: 6px 12px;
  border-radius: 16px;
  background: #f5f5f5;
  color: #555;
  font-size: 13px;
  cursor: pointer;
}
.filter-chip.on {
  background: #e6f4ff;
  color: #1677ff;
  font-weight: 600;
}
.filter-chip.clear {
  background: #fff1f0;
  color: #cf1322;
}
.order-id { font-size: 12px; color: #666; word-break: break-all; display: block; margin-bottom: 4px; }
.link-btn { font-size: 11px; padding: 2px 8px; }
.cell-main {
  color: #222;
  font-size: 13px;
  line-height: 1.5;
  word-break: break-all;
}

.cell-sub {
  margin-top: 4px;
  color: #999;
  font-size: 12px;
  line-height: 1.4;
  word-break: break-all;
}
</style>

