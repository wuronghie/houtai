<template>
  <view class="chat-page">
    <view v-if="loading && !messages.length" class="center-state">加载中...</view>
    <view v-else-if="errorMsg" class="center-state">{{ errorMsg }}</view>
    <view v-else>
      <view class="chat-header admin-card">
        <view class="header-row">
          <text class="header-title">双方聊天记录</text>
          <button class="uni-button" size="mini" type="default" @click="reload">刷新</button>
        </view>
        <view class="header-meta">
          <text>家长：{{ conversation.parent_name || '—' }}</text>
          <text class="meta-dot">·</text>
          <text>教师：{{ conversation.teacher_name || '—' }}</text>
        </view>
        <view class="header-meta muted">
          <text>会话ID：{{ conversation._id || '—' }}</text>
          <text v-if="conversation.appointment_id" class="meta-dot">·</text>
          <text v-if="conversation.appointment_id">预约ID：{{ conversation.appointment_id }}</text>
        </view>
      </view>

      <view v-if="!messages.length" class="center-state empty-state">暂无聊天消息</view>
      <scroll-view v-else scroll-y class="message-scroll" :scroll-into-view="scrollIntoView">
        <view v-if="hasMore" class="load-more">
          <button class="uni-button" size="mini" type="default" :loading="loadingMore" @click="loadMore">
            加载更早消息
          </button>
        </view>
        <view
          v-for="item in messages"
          :key="item._id"
          :id="'msg-' + item._id"
          class="message-row"
          :class="item.sender_role === 'teacher' ? 'from-teacher' : 'from-parent'"
        >
          <view class="message-meta">
            <text class="sender-tag" :class="item.sender_role === 'teacher' ? 'tag-teacher' : 'tag-parent'">
              {{ item.sender_label || (item.sender_role === 'teacher' ? '教师' : '家长') }}
            </text>
            <text class="sender-name">{{ item.sender_name || '—' }}</text>
            <text class="send-time">{{ formatTime(item.create_time) }}</text>
          </view>
          <view class="message-bubble">
            <text v-if="item.message_type === 'text' || !item.message_type" class="message-text">
              {{ getMessageText(item) }}
            </text>
            <image
              v-else-if="item.message_type === 'image'"
              class="message-image"
              :src="getImageUrl(item)"
              mode="widthFix"
              @click="previewImage(getImageUrl(item))"
            />
            <text v-else class="message-text">{{ getMessageText(item) }}</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      conversationId: '',
      appointmentId: '',
      teacherId: '',
      parentId: '',
      conversation: {},
      messages: [],
      page: 1,
      pageSize: 50,
      total: 0,
      hasMore: false,
      loading: false,
      loadingMore: false,
      errorMsg: '',
      scrollIntoView: ''
    }
  },
  onLoad(options) {
    this.conversationId = options.conversation_id || ''
    this.appointmentId = options.appointment_id || ''
    this.teacherId = options.teacher_id || ''
    this.parentId = options.parent_id || ''
    this.reload()
  },
  methods: {
    async reload() {
      this.page = 1
      this.messages = []
      this.hasMore = false
      await this.loadMessages(false)
    },
    async loadMore() {
      if (!this.hasMore || this.loadingMore) return
      this.page += 1
      await this.loadMessages(true)
    },
    async loadMessages(append) {
      if (append) {
        this.loadingMore = true
      } else {
        this.loading = true
        this.errorMsg = ''
      }
      try {
        const paymentRefund = uniCloud.importObject('payment-refund', { customUI: true })
        const res = await paymentRefund.adminGetConversationMessages({
          isAdmin: true,
          conversation_id: this.conversationId,
          appointment_id: this.appointmentId,
          teacher_id: this.teacherId,
          parent_id: this.parentId,
          page: this.page,
          pageSize: this.pageSize
        })
        if (res.code !== 0 || !res.data) {
          throw new Error(res.message || '加载聊天记录失败')
        }
        this.conversation = res.data.conversation || {}
        if (res.data.conversation && res.data.conversation._id) {
          this.conversationId = res.data.conversation._id
        }
        if (res.data.conversation && res.data.conversation.appointment_id) {
          this.appointmentId = res.data.conversation.appointment_id
        }
        const list = res.data.messages || []
        this.messages = append ? [...list, ...this.messages] : list
        this.total = res.data.total || 0
        this.hasMore = !!res.data.hasMore
        if (!append && this.messages.length) {
          const last = this.messages[this.messages.length - 1]
          this.scrollIntoView = 'msg-' + last._id
        }
      } catch (e) {
        console.error('[chat/messages]', e)
        this.errorMsg = e.message || '加载聊天记录失败'
        if (!append) {
          this.messages = []
        }
      } finally {
        this.loading = false
        this.loadingMore = false
      }
    },
    getMessageText(item) {
      if (!item) return ''
      const content = item.content
      if (typeof content === 'string') return content
      if (!content || typeof content !== 'object') return '[空消息]'
      if (item.message_type === 'text' && content.text) return content.text
      if (item.message_type === 'voice') return '[语音消息]'
      if (item.message_type === 'location') return content.address ? `[位置] ${content.address}` : '[位置消息]'
      if (item.message_type === 'card') return content.title ? `[卡片] ${content.title}` : '[卡片消息]'
      if (content.text) return content.text
      return '[不支持的消息类型]'
    },
    getImageUrl(item) {
      const content = item && item.content
      if (!content) return ''
      if (typeof content === 'string') return content
      return content.image_url || content.url || ''
    },
    previewImage(url) {
      if (!url) return
      uni.previewImage({ urls: [url], current: url })
    },
    formatTime(timestamp) {
      if (!timestamp) return ''
      const date = new Date(timestamp)
      const pad = n => String(n).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    }
  }
}
</script>

<style scoped>
.chat-page {
  min-height: 100vh;
  background: #f5f6f8;
  display: flex;
  flex-direction: column;
}

.center-state {
  text-align: center;
  padding: 80px 20px;
  color: #999;
}

.empty-state {
  background: #fff;
  margin: 12px;
  border-radius: 8px;
}

.chat-header {
  margin: 12px;
  padding: 14px 16px;
  background: #fff;
  border-radius: 8px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #222;
}

.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
  color: #444;
  line-height: 1.6;
}

.header-meta.muted {
  margin-top: 4px;
  font-size: 12px;
  color: #999;
}

.meta-dot {
  color: #ccc;
}

.message-scroll {
  flex: 1;
  height: calc(100vh - 160px);
  padding: 0 12px 20px;
  box-sizing: border-box;
}

.load-more {
  text-align: center;
  padding: 10px 0 16px;
}

.message-row {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
}

.message-row.from-parent {
  align-items: flex-start;
}

.message-row.from-teacher {
  align-items: flex-end;
}

.message-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}

.from-teacher .message-meta {
  flex-direction: row-reverse;
}

.sender-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
}

.tag-parent {
  background: #ecf5ff;
  color: #409eff;
}

.tag-teacher {
  background: #f0f9eb;
  color: #67c23a;
}

.sender-name {
  font-size: 12px;
  color: #666;
}

.send-time {
  font-size: 11px;
  color: #aaa;
}

.message-bubble {
  max-width: 78%;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.from-parent .message-bubble {
  border-top-left-radius: 2px;
}

.from-teacher .message-bubble {
  background: #e8f4ff;
  border-top-right-radius: 2px;
}

.message-text {
  font-size: 14px;
  color: #333;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
}

.message-image {
  max-width: 220px;
  border-radius: 6px;
}
</style>
