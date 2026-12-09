<template>
  <view class="uni-container">
    <view class="form-tip">
      批量发放会自动跳过已有未使用同模板券的用户，并发送系统消息。按角色/活动发放会分页处理，人数较多时请耐心等待。
    </view>

    <uni-forms :model="formData">
      <uni-forms-item label="发放方式" required>
        <uni-data-checkbox v-model="formData.mode" :localdata="modeOptions" :disabled="!!lockedActivityId"></uni-data-checkbox>
      </uni-forms-item>

      <uni-forms-item v-if="formData.mode === 'activity'" label="优惠活动" required>
        <uni-data-select
          v-model="formData.activity_id"
          :localdata="activityOptions"
          placeholder="请选择要补发的活动"
          :disabled="!!lockedActivityId"
        ></uni-data-select>
        <view v-if="preview.activity_name" class="field-hint">
          当前活动：{{ preview.activity_name }}（{{ activityTypeText(preview.activity_type) }}），已发放 {{ preview.issued_already || 0 }} 张
        </view>
      </uni-forms-item>

      <uni-forms-item v-if="formData.mode !== 'activity'" name="coupon_id" label="优惠券模板" required>
        <uni-data-select
          v-model="formData.coupon_id"
          :localdata="couponOptions"
          placeholder="请选择优惠券模板"
        ></uni-data-select>
      </uni-forms-item>

      <uni-forms-item v-if="formData.mode === 'role'" label="发放角色" required>
        <uni-data-checkbox v-model="formData.role" :localdata="roleOptions"></uni-data-checkbox>
      </uni-forms-item>

      <uni-forms-item v-if="formData.mode === 'users'" label="查找用户">
        <view class="user-search-box">
          <view class="user-search-row">
            <uni-easyinput
              v-model="userKeyword"
              placeholder="输入昵称 / 用户名 / 手机号 / 用户ID"
              @confirm="searchUsers"
            ></uni-easyinput>
            <button type="primary" size="mini" class="search-btn" :loading="userSearching" @click="searchUsers">查询</button>
          </view>
          <view v-if="userSearchTip" class="field-hint">{{ userSearchTip }}</view>
          <view v-if="userResults.length" class="user-result-list">
            <view
              v-for="item in userResults"
              :key="item._id"
              class="user-result-item"
              :class="{ active: isSelected(item._id) }"
              @click="toggleUser(item)"
            >
              <view class="user-result-main">
                <text class="user-name">{{ item.display_name }}</text>
                <text class="user-role">{{ item.role_text }}</text>
              </view>
              <view class="user-result-sub">手机：{{ item.mobile || '-' }} · ID：{{ item._id }}</view>
            </view>
          </view>
          <view class="uid-paste">
            <uni-easyinput
              type="textarea"
              v-model="uidPaste"
              placeholder="也可粘贴多个用户ID，逗号或换行分隔"
            ></uni-easyinput>
            <button size="mini" class="search-btn" @click="addPastedIds">加入名单</button>
          </view>
        </view>
      </uni-forms-item>

      <uni-forms-item v-if="formData.mode === 'users'" label="已选用户">
        <view v-if="!selectedUsers.length" class="field-hint">尚未选择用户</view>
        <view v-else class="selected-list">
          <view v-for="item in selectedUsers" :key="item._id" class="selected-chip">
            <text>{{ item.display_name }}（{{ item.role_text || item.role }}）</text>
            <text class="chip-remove" @click="removeUser(item._id)">移除</text>
          </view>
        </view>
      </uni-forms-item>

      <uni-forms-item label="备注">
        <uni-easyinput type="textarea" placeholder="例如：暑期活动批量发放" v-model="formData.remark"></uni-easyinput>
      </uni-forms-item>
    </uni-forms>

    <view class="preview-card" v-if="preview.target_count != null">
      <view class="preview-row">预计发放对象：<text class="num">{{ preview.target_count }}</text> 人</view>
      <view class="preview-row" v-if="preview.coupon_name">优惠券：{{ preview.coupon_name }}</view>
      <view class="preview-row" v-if="preview.warnings && preview.warnings.length">
        <text v-for="(w, i) in preview.warnings" :key="i" class="warn">{{ w }}</text>
      </view>
    </view>

    <view class="progress-text" v-if="progressText">{{ progressText }}</view>

    <view class="uni-button-group">
      <button type="default" class="uni-button" style="width: 120px;" :loading="previewing" @click="previewIssue">预览人数</button>
      <button type="primary" class="uni-button" style="width: 140px;" :loading="running" @click="confirmIssue">确认发放</button>
      <navigator open-type="navigateBack" style="margin-left: 15px;">
        <button class="uni-button" style="width: 100px;">返回</button>
      </navigator>
    </view>
  </view>
</template>

<script>
  import { searchUsersByKeyword } from '../../js_sdk/utils/userSearch.js'
  import { activityTypeText } from '../../js_sdk/utils/couponActivityTypes.js'

  const db = uniCloud.database()

  export default {
    data() {
      return {
        lockedActivityId: '',
        formData: {
          mode: 'users',
          coupon_id: '',
          activity_id: '',
          role: 'parent',
          remark: ''
        },
        modeOptions: [
          { value: 'users', text: '指定用户' },
          { value: 'role', text: '按角色全员' },
          { value: 'activity', text: '按活动补发' }
        ],
        roleOptions: [
          { value: 'parent', text: '家长' },
          { value: 'teacher', text: '教师' },
          { value: 'all', text: '全部用户' }
        ],
        couponOptions: [],
        activityOptions: [],
        userKeyword: '',
        userSearching: false,
        userSearchTip: '',
        userResults: [],
        selectedUsers: [],
        uidPaste: '',
        preview: {},
        previewing: false,
        running: false,
        progressText: ''
      }
    },
    onLoad(e) {
      this.loadCoupons()
      this.loadActivities()
      if (e && e.activity_id) {
        this.lockedActivityId = e.activity_id
        this.formData.mode = 'activity'
        this.formData.activity_id = e.activity_id
        this.$nextTick(() => this.previewIssue())
      }
    },
    methods: {
      activityTypeText,
      couponObject() {
        return uniCloud.importObject('coupon-center', { customUI: true })
      },
      loadCoupons() {
        db.collection('coupons')
          .field('name,_id,status,target_role,type,amount,discount,min_spend')
          .get()
          .then((res) => {
            const list = (res.result && res.result.data) || res.data || []
            this.couponOptions = list
              .filter((item) => item.status === 'active')
              .map((item) => {
                const roleText = item.target_role === 'teacher' ? '教师' : item.target_role === 'all' ? '全部' : '家长'
                const amountText = item.type === 'amount'
                  ? `减¥${Number(item.amount || 0).toFixed(2)}`
                  : `${(Number(item.discount || 0) * 10).toFixed(1)}折`
                return {
                  value: item._id,
                  text: `${item.name}｜${roleText}｜${amountText}`
                }
              })
          })
          .catch((err) => {
            uni.showModal({ content: err.message || '加载优惠券模板失败', showCancel: false })
          })
      },
      loadActivities() {
        db.collection('coupon-activities')
          .field('_id,name,type,status,coupon_id')
          .orderBy('create_time', 'desc')
          .limit(100)
          .get()
          .then((res) => {
            const list = (res.result && res.result.data) || res.data || []
            this.activityOptions = list.map((item) => ({
              value: item._id,
              text: `${item.name}（${activityTypeText(item.type)}${item.status === 'active' ? '' : '·停用'}）`
            }))
          })
          .catch((err) => {
            console.warn('[batch] loadActivities failed:', err)
          })
      },
      isSelected(id) {
        return this.selectedUsers.some((u) => u._id === id)
      },
      toggleUser(item) {
        if (!item || !item._id) return
        if (this.isSelected(item._id)) {
          this.removeUser(item._id)
          return
        }
        this.selectedUsers.push(item)
      },
      removeUser(id) {
        this.selectedUsers = this.selectedUsers.filter((u) => u._id !== id)
      },
      async searchUsers() {
        const kw = String(this.userKeyword || '').trim()
        if (!kw) {
          this.userSearchTip = '请输入昵称、用户名、手机号或用户ID'
          this.userResults = []
          return
        }
        this.userSearching = true
        this.userSearchTip = '查询中...'
        try {
          const list = await searchUsersByKeyword(kw, { limit: 30 })
          this.userResults = list
          this.userSearchTip = list.length ? `找到 ${list.length} 个用户，点击加入发放名单` : `未找到与「${kw}」匹配的用户`
        } catch (e) {
          this.userResults = []
          this.userSearchTip = e.message || '查询失败'
        } finally {
          this.userSearching = false
        }
      },
      addPastedIds() {
        const raw = String(this.uidPaste || '')
        const ids = raw.split(/[\s,，;；]+/).map((s) => s.trim()).filter(Boolean)
        if (!ids.length) {
          uni.showToast({ title: '请先粘贴用户ID', icon: 'none' })
          return
        }
        ids.forEach((id) => {
          if (this.isSelected(id)) return
          this.selectedUsers.push({
            _id: id,
            display_name: id,
            role: '',
            role_text: '待校验'
          })
        })
        this.uidPaste = ''
        uni.showToast({ title: `已加入 ${ids.length} 个ID`, icon: 'none' })
      },
      buildParams(extra = {}) {
        const mode = this.formData.mode
        const params = {
          isAdmin: true,
          mode,
          remark: this.formData.remark,
          skip_existing: true,
          ...extra
        }
        if (mode === 'users') {
          params.user_ids = this.selectedUsers.map((u) => u._id)
          params.coupon_id = this.formData.coupon_id
        } else if (mode === 'role') {
          params.role = this.formData.role
          params.coupon_id = this.formData.coupon_id
        } else {
          params.activity_id = this.formData.activity_id
        }
        return params
      },
      async previewIssue() {
        if (this.formData.mode === 'users' && !this.selectedUsers.length) {
          uni.showToast({ title: '请先选择用户', icon: 'none' })
          return
        }
        if (this.formData.mode === 'role' && !this.formData.coupon_id) {
          uni.showToast({ title: '请选择优惠券模板', icon: 'none' })
          return
        }
        if (this.formData.mode === 'activity' && !this.formData.activity_id) {
          uni.showToast({ title: '请选择优惠活动', icon: 'none' })
          return
        }
        this.previewing = true
        try {
          const res = await this.couponObject().adminPreviewIssue(this.buildParams())
          if (!res || res.code !== 0) {
            throw new Error((res && res.message) || '预览失败')
          }
          this.preview = res.data || {}
        } catch (e) {
          uni.showModal({ content: e.message || '预览失败', showCancel: false })
        } finally {
          this.previewing = false
        }
      },
      confirmIssue() {
        const mode = this.formData.mode
        if (mode === 'users' && !this.selectedUsers.length) {
          uni.showToast({ title: '请先选择用户', icon: 'none' })
          return
        }
        if (mode !== 'activity' && !this.formData.coupon_id) {
          uni.showToast({ title: '请选择优惠券模板', icon: 'none' })
          return
        }
        if (mode === 'activity' && !this.formData.activity_id) {
          uni.showToast({ title: '请选择优惠活动', icon: 'none' })
          return
        }

        const countText = this.preview.target_count != null
          ? `预计最多 ${this.preview.target_count} 人`
          : (mode === 'users' ? `${this.selectedUsers.length} 人` : '对应用户')
        uni.showModal({
          title: '确认发放',
          content: `将向${countText}发放优惠券。已有未使用同模板券的用户会自动跳过。是否继续？`,
          success: (ret) => {
            if (ret.confirm) this.runIssue()
          }
        })
      },
      async runIssue() {
        this.running = true
        this.progressText = '开始发放...'
        let issued = 0
        let skipped = 0
        let failed = 0
        let skip = 0
        try {
          if (this.formData.mode === 'users') {
            const res = await this.couponObject().adminBatchIssue(this.buildParams())
            if (!res || res.code !== 0) {
              throw new Error((res && res.message) || '发放失败')
            }
            issued = res.data.issued || 0
            skipped = res.data.skipped || 0
            failed = res.data.failed || 0
          } else {
            let done = false
            let guard = 0
            while (!done && guard < 200) {
              const res = await this.couponObject().adminBatchIssue(this.buildParams({
                skip,
                limit: 80
              }))
              if (!res || res.code !== 0) {
                throw new Error((res && res.message) || '发放失败')
              }
              issued += res.data.issued || 0
              skipped += res.data.skipped || 0
              failed += res.data.failed || 0
              skip = res.data.next_skip || (skip + 80)
              done = !!res.data.done
              this.progressText = `已处理 ${skip} 人，成功 ${issued}，跳过 ${skipped}，失败 ${failed}`
              guard += 1
            }
          }
          this.progressText = `发放完成：成功 ${issued} 张，跳过 ${skipped}，失败 ${failed}`
          uni.showModal({
            title: '发放完成',
            content: `成功 ${issued} 张，跳过 ${skipped} 张，失败 ${failed} 张。`,
            showCancel: false,
            success: () => {
              try {
                const channel = this.getOpenerEventChannel && this.getOpenerEventChannel()
                if (channel && channel.emit) channel.emit('refreshData')
              } catch (err) {}
              setTimeout(() => uni.navigateBack(), 300)
            }
          })
        } catch (e) {
          uni.showModal({ content: e.message || '发放失败', showCancel: false })
        } finally {
          this.running = false
        }
      }
    }
  }
</script>

<style scoped>
.form-tip {
  margin-bottom: 16px;
  padding: 12px 14px;
  background: #f0f7ff;
  border: 1px solid #d6e8ff;
  border-radius: 8px;
  color: #3d5a80;
  font-size: 13px;
  line-height: 1.6;
}
.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #888;
  line-height: 1.5;
}
.user-search-box {
  width: 100%;
}
.user-search-row,
.uid-paste {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.uid-paste {
  margin-top: 10px;
}
.search-btn {
  flex-shrink: 0;
  margin-top: 4px;
}
.user-result-list {
  margin-top: 8px;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid #e5e5e5;
  border-radius: 6px;
}
.user-result-item {
  padding: 10px 12px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}
.user-result-item.active {
  background: #e8f4ff;
}
.user-result-main {
  display: flex;
  align-items: center;
  gap: 8px;
}
.user-name {
  font-size: 14px;
  font-weight: 600;
}
.user-role {
  font-size: 12px;
  color: #4A90E2;
  background: #eef6ff;
  padding: 1px 6px;
  border-radius: 10px;
}
.user-result-sub {
  font-size: 12px;
  color: #888;
  margin-top: 4px;
}
.selected-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.selected-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: #f6f7fb;
  border-radius: 16px;
  font-size: 12px;
}
.chip-remove {
  color: #ff4d4f;
  cursor: pointer;
}
.preview-card {
  margin: 12px 0 4px;
  padding: 12px 14px;
  background: #fafafa;
  border-radius: 8px;
  font-size: 13px;
  color: #333;
}
.preview-row + .preview-row {
  margin-top: 6px;
}
.num {
  font-weight: 700;
  color: #1890ff;
}
.warn {
  display: block;
  color: #d48806;
}
.progress-text {
  margin: 8px 0 4px;
  font-size: 13px;
  color: #07c160;
}
</style>
