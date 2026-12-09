<template>
	<view class="user-detail-page">
		<view v-if="loading" class="center-state">加载中...</view>
		<view v-else-if="!user" class="center-state empty">未找到该用户</view>

		<template v-else>
			<!-- 头部：头像 + 主要身份 + 快捷操作 -->
			<view class="hero-card">
				<view class="hero-main">
					<image v-if="user.avatar" :src="displayImageUrl(user.avatar)" mode="aspectFill" class="hero-avatar" />
					<view v-else class="hero-avatar hero-avatar-empty">
						<text>{{ (user.nickname || user.username || 'U').slice(0, 1).toUpperCase() }}</text>
					</view>
					<view class="hero-info">
						<view class="hero-title">
							<text class="hero-name">{{ displayName }}</text>
							<text class="audit-badge" :class="userTypeBadgeClass">{{ user.user_type || '用户' }}</text>
							<text class="audit-badge" :class="statusBadgeClass">{{ statusText }}</text>
						</view>
						<view class="hero-meta">
							<text class="hero-meta-item id-copy" @click="copyText(user._id, '用户ID')" title="点击复制用户ID">ID：<text class="mono">{{ user._id }}</text></text>
							<text class="hero-meta-item" v-if="user.mobile">手机：{{ user.mobile }}</text>
							<text class="hero-meta-item" v-if="user.username">用户名：{{ user.username }}</text>
							<text class="hero-meta-item">注册：{{ formatDate(user.register_date) }}</text>
							<text class="hero-meta-item">最近登录：{{ formatDate(user.last_login_date) || '从未登录' }}</text>
						</view>
					</view>
				</view>
				<view class="hero-actions">
					<button
						class="uni-button"
						size="mini"
						:type="Number(user.status) === 0 ? 'warn' : 'primary'"
						@click="toggleStatus">
						{{ Number(user.status) === 0 ? '禁用账号' : '启用账号' }}
					</button>
					<button class="uni-button" size="mini" type="default" @click="openCommentDialog">修改备注</button>
					<button class="uni-button" size="mini" type="primary" @click="goEdit">编辑资料</button>
					<button class="uni-button" size="mini" type="default" @click="goBack">返回列表</button>
				</view>
			</view>

			<!-- 两列卡片：基础信息 + 联系与安全 -->
			<view class="grid-2">
				<view class="admin-card">
					<view class="admin-card-header"><text class="admin-card-title">基础信息</text></view>
					<view class="info-grid">
						<view class="info-item"><text class="label">昵称</text><text class="value">{{ user.nickname || '-' }}</text></view>
						<view class="info-item"><text class="label">性别</text><text class="value">{{ genderText }}</text></view>
						<view class="info-item"><text class="label">账号类型</text><text class="value">{{ user.user_type || '-' }}</text></view>
						<view class="info-item"><text class="label">角色</text><text class="value">{{ user.role_display || '-' }}</text></view>
					<view class="info-item full">
						<text class="label">联系手机号</text>
						<view class="wechat-field">
							<text v-if="primaryMobile" class="value highlight-mobile">{{ primaryMobile }}</text>
							<text v-else class="admin-text-danger">未填写，无法主动联系</text>
							<text v-if="primaryMobile" class="copy-btn" @click="copyText(primaryMobile, '手机号')">复制</text>
							<text v-if="primaryMobile" class="copy-btn call-btn" @click="callMobile(primaryMobile)">拨号</text>
							<text v-if="mobileSource" class="admin-text-muted wechat-source">来源：{{ mobileSource }}</text>
						</view>
					</view>
						<view class="info-item"><text class="label">积分</text><text class="value">{{ user.score || 0 }}</text></view>
						<view class="info-item"><text class="label">可登录应用</text><text class="value">{{ dcloudAppidText }}</text></view>
						<view class="info-item full">
							<text class="label">标签</text>
							<view class="tags-wrap">
								<text v-for="(t, i) in (user.tags || [])" :key="i" class="tag-pill">{{ t }}</text>
								<text v-if="!user.tags || !user.tags.length" class="muted">无</text>
							</view>
						</view>
						<view class="info-item full">
							<text class="label">备注</text>
							<text class="value">{{ user.comment || '无' }}</text>
						</view>
					</view>
				</view>
				<view class="admin-card">
					<view class="admin-card-header"><text class="admin-card-title">联系与安全</text></view>
					<view class="info-grid">
						<view class="info-item"><text class="label">手机号</text><text class="value">{{ user.mobile || '-' }}{{ user.mobile_confirmed ? '（已验证）' : '' }}</text></view>
						<view class="info-item"><text class="label">邮箱</text><text class="value">{{ user.email || '-' }}{{ user.email_confirmed ? '（已验证）' : '' }}</text></view>
						<view class="info-item"><text class="label">微信 UnionID</text><text class="value mono small">{{ user.wx_unionid || '-' }}</text></view>
						<view class="info-item"><text class="label">QQ UnionID</text><text class="value mono small">{{ user.qq_unionid || '-' }}</text></view>
						<view class="info-item"><text class="label">最近登录 IP</text><text class="value mono small">{{ user.last_login_ip || '-' }}</text></view>
						<view class="info-item"><text class="label">注册时间</text><text class="value">{{ formatDate(user.register_date) }}</text></view>
						<view class="info-item"><text class="label">最近登录</text><text class="value">{{ formatDate(user.last_login_date) || '从未登录' }}</text></view>
						<view class="info-item"><text class="label">账号状态</text><text class="value">{{ statusText }}</text></view>
					</view>
				</view>
			</view>

			<!-- 家长/学生信息 -->
			<view v-if="user.parent_info && (user.parent_info.real_name || user.parent_info.student_name)" class="admin-card">
				<view class="admin-card-header"><text class="admin-card-title">家长/学生信息</text></view>
				<view class="info-grid grid-4col">
					<view class="info-item"><text class="label">家长姓名</text><text class="value">{{ user.parent_info.real_name || '-' }}</text></view>
					<view class="info-item"><text class="label">学生姓名</text><text class="value">{{ user.parent_info.student_name || '-' }}</text></view>
					<view class="info-item"><text class="label">孩子性别</text><text class="value">{{ childGenderText }}</text></view>
					<view class="info-item"><text class="label">年级</text><text class="value">{{ user.parent_info.student_grade || '-' }}</text></view>
					<view class="info-item"><text class="label">主要科目</text><text class="value">{{ user.parent_info.subject || '-' }}</text></view>
					<view class="info-item">
						<text class="label">联系手机</text>
						<view class="wechat-field inline">
							<text v-if="user.parent_info.phone || user.mobile" class="value highlight-mobile">{{ user.parent_info.phone || user.mobile }}</text>
							<text v-else class="muted">-</text>
							<text v-if="user.parent_info.phone || user.mobile" class="copy-btn" @click="copyText(user.parent_info.phone || user.mobile, '手机号')">复制</text>
							<text v-if="user.parent_info.phone || user.mobile" class="copy-btn call-btn" @click="callMobile(user.parent_info.phone || user.mobile)">拨号</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 教师资料与钱包 -->
			<view v-if="isTeacher" class="admin-card">
				<view class="admin-card-header">
					<text class="admin-card-title">教师资料与钱包</text>
					<button v-if="teacherProfile" class="uni-button" size="mini" type="primary"
						@click="goTeacherEdit">编辑教师资料</button>
				</view>
				<view v-if="teacherProfile" class="info-grid grid-4col">
					<view class="info-item"><text class="label">显示名称</text><text class="value">{{ teacherProfile.display_name || '-' }}</text></view>
					<view class="info-item"><text class="label">主要科目</text><text class="value">{{ (teacherProfile.subjects || []).join('、') || '-' }}</text></view>
					<view class="info-item"><text class="label">时薪</text><text class="value">¥{{ teacherProfile.hourly_rate || 0 }}/小时</text></view>
					<view class="info-item">
						<text class="label">审核状态</text>
						<text class="audit-badge" :class="teacherAuditClass">{{ teacherAuditText }}</text>
					</view>
				<view class="info-item full">
					<text class="label">教师联系手机号</text>
					<view class="wechat-field">
						<text v-if="teacherProfile.contact_mobile" class="value highlight-mobile">{{ teacherProfile.contact_mobile }}</text>
						<text v-else class="admin-text-danger">教师尚未填写，可提醒其在教师端完善资料</text>
						<text v-if="teacherProfile.contact_mobile" class="copy-btn" @click="copyText(teacherProfile.contact_mobile, '教师手机号')">复制</text>
						<text v-if="teacherProfile.contact_mobile" class="copy-btn call-btn" @click="callMobile(teacherProfile.contact_mobile)">拨号</text>
					</view>
				</view>
				</view>
				<view v-else class="muted">暂无教师资料</view>
				<view v-if="teacherWallet" class="wallet-grid">
					<view class="wallet-cell">
						<text class="wallet-label">可提现余额</text>
						<text class="wallet-value highlight">¥{{ Number(teacherWallet.balance || 0).toFixed(2) }}</text>
					</view>
					<view class="wallet-cell">
						<text class="wallet-label">累计收入</text>
						<text class="wallet-value">¥{{ Number(teacherWallet.total_income || 0).toFixed(2) }}</text>
					</view>
					<view class="wallet-cell">
						<text class="wallet-label">累计提现</text>
						<text class="wallet-value">¥{{ Number(teacherWallet.total_withdraw || 0).toFixed(2) }}</text>
					</view>
				</view>
			</view>

			<!-- 优惠券 + 邀请关系（两列） -->
			<view class="grid-2">
				<view class="admin-card">
					<view class="admin-card-header">
						<text class="admin-card-title">优惠券</text>
						<button class="uni-button" size="mini" type="default" @click="goUserCoupons">查看全部</button>
					</view>
					<view class="coupon-summary">
						<view class="coupon-cell">
							<text class="coupon-label">持有</text>
							<text class="coupon-value">{{ couponStats.total }}</text>
						</view>
						<view class="coupon-cell">
							<text class="coupon-label">可用</text>
							<text class="coupon-value admin-text-success">{{ couponStats.available }}</text>
						</view>
						<view class="coupon-cell">
							<text class="coupon-label">已用</text>
							<text class="coupon-value admin-text-muted">{{ couponStats.used }}</text>
						</view>
						<view class="coupon-cell">
							<text class="coupon-label">已过期</text>
							<text class="coupon-value admin-text-danger">{{ couponStats.expired }}</text>
						</view>
					</view>
				</view>
				<view class="admin-card">
					<view class="admin-card-header">
						<text class="admin-card-title">邀请关系</text>
					</view>
					<view class="invite-grid">
						<view class="invite-cell">
							<text class="invite-label">我的邀请码</text>
							<text class="invite-value mono">{{ user.my_invite_code || '-' }}</text>
						</view>
						<view class="invite-cell">
							<text class="invite-label">我的邀请人</text>
							<text class="invite-value">{{ inviter.display || '未绑定' }}</text>
							<text v-if="inviter.bindTime" class="invite-sub">绑定时间：{{ formatDate(inviter.bindTime) }}</text>
						</view>
						<view class="invite-cell">
							<text class="invite-label">我邀请了</text>
							<text class="invite-value admin-text-primary">{{ invitees.total }} 人</text>
						</view>
					</view>
					<view v-if="invitees.list.length" class="invitee-list">
						<view v-for="inv in invitees.list.slice(0, 5)" :key="inv._id" class="invitee-row">
							<text class="invitee-name">{{ resolveDisplayName(inv) }}</text>
							<text class="invitee-meta admin-text-muted mono small">{{ inv._id }}</text>
							<text class="invitee-meta">{{ formatDate(inv.register_date) }}</text>
						</view>
						<view v-if="invitees.list.length > 5" class="invitee-more admin-text-muted">
							仅显示最近 5 位，共 {{ invitees.total }} 位受邀用户
						</view>
					</view>
				</view>
			</view>

			<!-- 预约记录 -->
			<view class="admin-card">
				<view class="admin-card-header">
					<text class="admin-card-title">预约记录（{{ appointments.length }}）</text>
					<button class="uni-button" size="mini" type="default" @click="goAppointmentList">预约列表</button>
				</view>
				<uni-table v-if="appointments.length" border stripe emptyText="暂无数据">
					<uni-tr>
						<uni-th align="center" width="80">类型</uni-th>
						<uni-th align="center" width="110">状态</uni-th>
						<uni-th align="center" width="110">金额</uni-th>
						<uni-th align="center">时间</uni-th>
						<uni-th align="center" width="80">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="a in appointments.slice(0, 10)" :key="a._id">
						<uni-td align="center">{{ (a.course_type || a.type) === 'trial' ? '试课' : '正式' }}</uni-td>
						<uni-td align="center">{{ getAppointmentStatusText(a.status) }}</uni-td>
						<uni-td align="center">¥{{ Number(a.total_amount || 0).toFixed(2) }}</uni-td>
						<uni-td align="center">{{ a.date }} {{ a.start_time || '' }}</uni-td>
						<uni-td align="center">
							<text class="link" @click="goAppointmentDetail(a._id)">详情</text>
						</uni-td>
					</uni-tr>
				</uni-table>
				<view v-else class="muted">暂无预约记录</view>
			</view>

			<!-- 聊天会话 -->
			<view class="admin-card">
				<view class="admin-card-header">
					<text class="admin-card-title">聊天会话（{{ conversations.length }}）</text>
					<button class="uni-button" size="mini" type="default" @click="goChatList">会话列表</button>
				</view>
				<uni-table v-if="conversations.length" border stripe emptyText="暂无数据">
					<uni-tr>
						<uni-th align="center">预约 ID</uni-th>
						<uni-th align="center">对方</uni-th>
						<uni-th align="center" width="120">状态</uni-th>
						<uni-th align="center" width="90">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="c in conversations.slice(0, 10)" :key="c._id">
						<uni-td align="center"><text class="mono small">{{ c.appointment_id || '-' }}</text></uni-td>
						<uni-td align="center">{{ user._id === c.parent_id ? '教师' : '家长' }}</uni-td>
						<uni-td align="center">{{ c.status || 'active' }}</uni-td>
						<uni-td align="center"><text class="link" @click="goChatMessages(c._id)">消息</text></uni-td>
					</uni-tr>
				</uni-table>
				<view v-else class="muted">暂无会话记录</view>
			</view>
		</template>
	</view>
</template>

<script>
import { displayImageUrl } from '../../../js_sdk/utils/cloudFile.js'
const db = uniCloud.database()
const dbCmd = db.command

function formatDate(v) {
	if (!v) return ''
	const ts = v.seconds ? v.seconds * 1000 : v
	const d = new Date(ts)
	if (isNaN(d.getTime())) return ''
	const pad = (n) => String(n).padStart(2, '0')
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default {
	data() {
		return {
			userId: '',
			loading: true,
			user: null,
			inviter: { display: '', bindTime: 0 },
			invitees: { total: 0, list: [] },
			teacherProfile: null,
			teacherWallet: null,
			appointments: [],
			conversations: [],
			couponStats: { total: 0, available: 0, used: 0, expired: 0 }
		}
	},
	computed: {
		displayName() {
			if (!this.user) return ''
			return this.user.parent_info && this.user.parent_info.real_name
				|| this.user.nickname
				|| this.user.username
				|| '未命名用户'
		},
		isTeacher() {
			const u = this.user
			if (!u) return false
			if (u.user_type === '老师') return true
			if (Array.isArray(u.role)) {
				return u.role.some(r => {
					if (typeof r === 'string') return r === 'teacher'
					return r && r.role_id === 'teacher'
				})
			}
			return u.role === 'teacher'
		},
		statusText() {
			const s = this.user && this.user.status
			const map = { 0: '正常', 1: '禁用', 2: '审核中', 3: '审核拒绝' }
			return map[Number(s)] || '正常'
		},
		statusBadgeClass() {
			const s = Number(this.user && this.user.status)
			if (s === 0) return 'audit-badge-approved'
			if (s === 1) return 'audit-badge-rejected'
			if (s === 2) return 'audit-badge-pending'
			if (s === 3) return 'audit-badge-rejected'
			return 'audit-badge-closed'
		},
		userTypeBadgeClass() {
			const t = this.user && this.user.user_type
			if (t === '家长') return 'audit-badge-approved'
			if (t === '老师') return 'audit-badge-pending'
			if (t === '后台账号') return 'audit-badge-rejected'
			return 'audit-badge-closed'
		},
		teacherAuditText() {
			const s = this.teacherProfile && this.teacherProfile.audit_status
			if (s === 'approved') return '已通过'
			if (s === 'rejected') return '已拒绝'
			return '待审核'
		},
		teacherAuditClass() {
			const s = this.teacherProfile && this.teacherProfile.audit_status
			if (s === 'approved') return 'audit-badge-approved'
			if (s === 'rejected') return 'audit-badge-rejected'
			return 'audit-badge-pending'
		},
		genderText() {
			const g = this.user && this.user.gender
			if (g === 1) return '男'
			if (g === 2) return '女'
			return '未填写'
		},
		childGenderText() {
			const g = this.user && this.user.parent_info && this.user.parent_info.student_gender
			if (g === 1 || g === '1' || g === 'male') return '男'
			if (g === 2 || g === '2' || g === 'female') return '女'
			return '未填写'
		},
		dcloudAppidText() {
			const a = this.user && this.user.dcloud_appid
			if (!a) return '未绑定'
			return Array.isArray(a) ? a.join('、') : a
		},
		primaryMobile() {
			const u = this.user
			if (!u) return ''
			const parentPhone = u.parent_info && u.parent_info.phone
			if (parentPhone) return parentPhone
			if (this.teacherProfile && this.teacherProfile.contact_mobile) return this.teacherProfile.contact_mobile
			if (u.mobile) return u.mobile
			return ''
		},
		mobileSource() {
			const u = this.user
			if (!u) return ''
			if (u.parent_info && u.parent_info.phone) return '家长注册资料'
			if (this.teacherProfile && this.teacherProfile.contact_mobile) return '教师资料'
			if (u.mobile) return '账号绑定手机号'
			return ''
		}
	},
	onLoad(options) {
		if (options && options.id) {
			this.userId = options.id
			this.loadAll()
		} else {
			this.loading = false
		}
	},
	methods: {
		displayImageUrl,
		getResultList(res) {
			if (res && Array.isArray(res.data)) return res.data
			if (res && res.result && Array.isArray(res.result.data)) return res.result.data
			return []
		},
		resolveDisplayName(u) {
			if (!u) return ''
			return (u.parent_info && u.parent_info.real_name) || u.nickname || u.username || u._id || ''
		},
		resolveUserType(u) {
			if (!u) return '用户'
			const roles = Array.isArray(u.role) ? u.role : (u.role ? [u.role] : [])
			const roleStrs = roles.map(r => (typeof r === 'string' ? r : (r && r.role_id))).filter(Boolean)
			if (roleStrs.indexOf('admin') > -1) return '后台账号'
			if (roleStrs.indexOf('teacher') > -1) return '老师'
			if (roleStrs.indexOf('parent') > -1 || (u.parent_info && u.parent_info.real_name)) return '家长'
			return '老师'
		},
		resolveRoleDisplay(u) {
			if (!u || !u.role) return '-'
			if (Array.isArray(u.role)) {
				return u.role.map(r => (typeof r === 'string' ? r : (r && r.role_name) || (r && r.role_id))).filter(Boolean).join('、') || '-'
			}
			return String(u.role)
		},
		async loadAll() {
			this.loading = true
			try {
				// 显式排除 password 等敏感字段，避免触发 uni-id-users.password.read 权限校验失败
				const userRes = await db.collection('uni-id-users')
					.doc(this.userId)
					.field('_id,username,nickname,avatar,avatar_file,gender,mobile,mobile_confirmed,email,email_confirmed,role,status,score,tags,comment,dcloud_appid,wx_unionid,qq_unionid,register_date,last_login_date,last_login_ip,my_invite_code,inviter_uid,invite_time,parent_info')
					.get()
				const userList = this.getResultList(userRes)
				const u = userList[0] || null
				if (!u) {
					this.loading = false
					return
				}
				u.user_type = this.resolveUserType(u)
				u.role_display = this.resolveRoleDisplay(u)
				this.user = u

				const uid = this.userId
				await Promise.all([
					this.loadTeacher(uid),
					this.loadAppointments(uid),
					this.loadConversations(uid),
					this.loadCouponStats(uid),
					this.loadInviteRelations(uid, u)
				])
			} catch (e) {
				uni.showToast({ title: '加载失败：' + (e.message || e.errMsg || ''), icon: 'none' })
			}
			this.loading = false
		},
		async loadTeacher(uid) {
			if (!this.isTeacher) return
			const [profileRes, walletRes] = await Promise.all([
				db.collection('teacher-profiles').where({ teacher_id: uid }).limit(1).get(),
				db.collection('teacher-wallet').where({ teacher_id: uid }).limit(1).get()
			])
			this.teacherProfile = this.getResultList(profileRes)[0] || null
			this.teacherWallet = this.getResultList(walletRes)[0] || null
		},
		async loadAppointments(uid) {
			try {
				const res = await db.collection('appointments')
					.where(dbCmd.or({ parent_id: uid }, { teacher_id: uid }))
					.orderBy('create_time', 'desc').limit(50).get()
				this.appointments = this.getResultList(res)
			} catch (e) {
				this.appointments = []
			}
		},
		async loadConversations(uid) {
			try {
				const res = await db.collection('chat-conversations')
					.where(dbCmd.or({ parent_id: uid }, { teacher_id: uid }))
					.orderBy('update_time', 'desc').limit(50).get()
				this.conversations = this.getResultList(res)
			} catch (e) {
				this.conversations = []
			}
		},
		async loadCouponStats(uid) {
			try {
				const res = await db.collection('user-coupons')
					.where({ user_id: uid })
					.field({ _id: true, status: true, expire_time: true })
					.limit(500).get()
				const list = this.getResultList(res)
				const now = Date.now()
				const stats = { total: list.length, available: 0, used: 0, expired: 0 }
				list.forEach(c => {
					const status = c.status || 'unused'
					if (status === 'used') stats.used++
					else if (status === 'expired') stats.expired++
					else if (c.expire_time && c.expire_time < now) stats.expired++
					else stats.available++
				})
				this.couponStats = stats
			} catch (e) {
				this.couponStats = { total: 0, available: 0, used: 0, expired: 0 }
			}
		},
		async loadInviteRelations(uid, user) {
			// 我的邀请人
			try {
				const inviterId = Array.isArray(user.inviter_uid) && user.inviter_uid.length
					? user.inviter_uid[0] : ''
				if (inviterId) {
					const r = await db.collection('uni-id-users')
						.doc(inviterId)
						.field('_id,nickname,username,parent_info')
						.get()
					const arr = this.getResultList(r)
					if (arr.length) {
						this.inviter = {
							display: this.resolveDisplayName(arr[0]) || inviterId,
							bindTime: user.invite_time || 0
						}
					} else {
						this.inviter = { display: inviterId, bindTime: user.invite_time || 0 }
					}
				}
			} catch (e) {}

			// 我邀请的人
			try {
				const [countRes, listRes] = await Promise.all([
					db.collection('uni-id-users').where({ inviter_uid: uid }).count(),
					db.collection('uni-id-users').where({ inviter_uid: uid })
						.field('_id,nickname,username,parent_info,register_date')
						.orderBy('register_date', 'desc').limit(10).get()
				])
				const total = countRes.total || (countRes.result && countRes.result.total) || 0
				this.invitees = { total, list: this.getResultList(listRes) }
			} catch (e) {
				this.invitees = { total: 0, list: [] }
			}
		},
		async toggleStatus() {
			if (!this.user) return
			const target = Number(this.user.status) === 0 ? 1 : 0
			const verb = target === 1 ? '禁用' : '启用'
			const confirmed = await new Promise(resolve => {
				uni.showModal({
					title: '确认' + verb,
					content: `确认${verb}用户「${this.displayName}」？`,
					success: r => resolve(r.confirm),
					fail: () => resolve(false)
				})
			})
			if (!confirmed) return
			try {
				const res = await db.collection('uni-id-users').doc(this.userId).update({ status: target })
				const updated = res.updated || (res.result && res.result.updated) || 0
				if (updated > 0) {
					this.user.status = target
					uni.showToast({ title: verb + '成功', icon: 'success' })
				} else {
					uni.showToast({ title: '未更新任何数据', icon: 'none' })
				}
			} catch (e) {
				uni.showModal({ title: '操作失败', content: e.message || '未知错误', showCancel: false })
			}
		},
		openCommentDialog() {
			if (!this.user) return
			const current = this.user.comment || ''
			// #ifdef H5
			const input = window.prompt('请输入备注（留空清除）', current)
			if (input === null) return
			this.saveComment(input.trim())
			// #endif
			// #ifndef H5
			uni.showModal({
				title: '修改备注',
				editable: true,
				placeholderText: '请输入备注',
				content: current,
				success: (r) => {
					if (r.confirm) this.saveComment((r.content || '').trim())
				}
			})
			// #endif
		},
		async saveComment(comment) {
			try {
				const res = await db.collection('uni-id-users').doc(this.userId).update({ comment })
				const updated = res.updated || (res.result && res.result.updated) || 0
				if (updated > 0) {
					this.user.comment = comment
					uni.showToast({ title: '已更新备注', icon: 'success' })
				}
			} catch (e) {
				uni.showModal({ title: '更新失败', content: e.message || '', showCancel: false })
			}
		},
		formatDate,
		getAppointmentStatusText(s) {
			const map = { pending_payment: '待支付', pending_confirm: '待确认', confirmed: '已确认', in_progress: '进行中', completed: '已完成', cancelled: '已取消', refunded: '已退款', refunding: '退款中' }
			return map[s] || s || '-'
		},
		goAppointmentList() { uni.navigateTo({ url: '/pages/appointments/list' }) },
		goAppointmentDetail(id) { uni.navigateTo({ url: '/pages/appointments/detail?id=' + id }) },
		goChatList() { uni.navigateTo({ url: '/pages/chat-conversations/list' }) },
		goChatMessages(convId) {
			uni.navigateTo({ url: '/pages/chat-conversations/messages?conversation_id=' + convId })
		},
		goEdit() { uni.navigateTo({ url: '/pages/system/user/edit?id=' + this.userId }) },
		goUserCoupons() { uni.navigateTo({ url: '/pages/user-coupons/list?user_id=' + this.userId }) },
		goTeacherEdit() {
			if (this.teacherProfile) {
				uni.navigateTo({ url: '/pages/teacher-profiles/edit?id=' + this.teacherProfile._id })
			}
		},
		goBack() { uni.navigateBack() },
		copyText(value, label) {
			if (!value) return
			uni.setClipboardData({
				data: String(value),
				success: () => { uni.showToast({ title: (label || '') + '已复制', icon: 'success' }) },
				fail: () => { uni.showToast({ title: '复制失败', icon: 'none' }) }
			})
		},
		callMobile(mobile) {
			if (!mobile) return
			// #ifdef H5
			window.location.href = 'tel:' + mobile
			return
			// #endif
			// #ifndef H5
			this.copyText(mobile, '手机号')
			// #endif
		}
	}
}
</script>

<style>
.user-detail-page {
	padding: 16px 20px 40px;
	background: #f5f6fa;
	min-height: 100vh;
	box-sizing: border-box;
}

.center-state {
	padding: 80px 0;
	text-align: center;
	color: #999;
	font-size: 14px;
}

.center-state.empty {
	color: #bbb;
}

.hero-card {
	background: #fff;
	border-radius: 10px;
	border: 1px solid #f0f0f0;
	padding: 20px;
	margin-bottom: 16px;
	display: flex;
	flex-wrap: wrap;
	gap: 16px;
	justify-content: space-between;
	align-items: center;
}

.hero-main {
	display: flex;
	align-items: center;
	gap: 16px;
	flex: 1;
	min-width: 0;
}

.hero-avatar {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	background: #e8eef7;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	overflow: hidden;
}

.hero-avatar-empty text {
	font-size: 28px;
	color: #2979ff;
	font-weight: 600;
}

.hero-info {
	flex: 1;
	min-width: 0;
}

.hero-title {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
	margin-bottom: 10px;
}

.hero-name {
	font-size: 20px;
	font-weight: 600;
	color: #222;
}

.hero-meta {
	display: flex;
	flex-wrap: wrap;
	gap: 6px 18px;
}

.hero-meta-item {
	font-size: 12px;
	color: #888;
}

.hero-meta-item.id-copy {
	color: #2979ff;
	cursor: pointer;
	user-select: none;
}

.hero-meta-item.id-copy:hover {
	text-decoration: underline;
}

.hero-actions {
	display: flex;
	gap: 8px;
	flex-wrap: wrap;
}

.grid-2 {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16px;
	margin-bottom: 16px;
}

@media (max-width: 900px) {
	.grid-2 {
		grid-template-columns: 1fr;
	}
}

.admin-card {
	background: #fff;
	border-radius: 10px;
	border: 1px solid #f0f0f0;
	padding: 16px 20px;
	margin-bottom: 16px;
}

.admin-card-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 14px;
}

.admin-card-title {
	font-size: 15px;
	font-weight: 600;
	color: #333;
}

.info-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 14px 20px;
}

.info-grid.grid-4col {
	grid-template-columns: repeat(4, 1fr);
}

@media (max-width: 900px) {
	.info-grid,
	.info-grid.grid-4col {
		grid-template-columns: repeat(2, 1fr);
	}
}

.info-item {
	display: flex;
	flex-direction: column;
	gap: 4px;
	min-width: 0;
}

.info-item.full {
	grid-column: 1 / -1;
}

.label {
	font-size: 12px;
	color: #999;
}

.value {
	font-size: 14px;
	color: #333;
	word-break: break-all;
}

.value.mono,
.mono {
	font-family: Menlo, Consolas, monospace;
}

.value.small,
.small {
	font-size: 12px;
}

.value.highlight,
.highlight {
	color: #19be6b;
	font-weight: 600;
}

.muted {
	color: #bbb;
	font-size: 13px;
}

.tags-wrap {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.tag-pill {
	padding: 2px 10px;
	background: #eef3ff;
	color: #2979ff;
	border-radius: 999px;
	font-size: 12px;
}

.wallet-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 12px;
	margin-top: 16px;
	padding-top: 16px;
	border-top: 1px dashed #eee;
}

.wallet-cell {
	padding: 12px 14px;
	background: #f8f9fb;
	border-radius: 6px;
}

.wallet-label {
	display: block;
	font-size: 12px;
	color: #888;
}

.wallet-value {
	display: block;
	margin-top: 6px;
	font-size: 18px;
	font-weight: 600;
	color: #333;
	font-family: "DIN", "Helvetica Neue", Arial, sans-serif;
}

.coupon-summary {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 10px;
}

.coupon-cell {
	padding: 14px 10px;
	text-align: center;
	background: #f8f9fb;
	border-radius: 6px;
}

.coupon-label {
	display: block;
	font-size: 12px;
	color: #888;
}

.coupon-value {
	display: block;
	margin-top: 6px;
	font-size: 20px;
	font-weight: 600;
	color: #333;
}

.invite-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 10px;
	margin-bottom: 8px;
}

.invite-cell {
	padding: 12px 14px;
	background: #f8f9fb;
	border-radius: 6px;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.invite-label {
	font-size: 12px;
	color: #888;
}

.invite-value {
	font-size: 16px;
	color: #333;
	font-weight: 600;
}

.invite-sub {
	font-size: 11px;
	color: #bbb;
}

.invitee-list {
	margin-top: 14px;
	padding-top: 14px;
	border-top: 1px dashed #eee;
}

.invitee-row {
	display: flex;
	gap: 14px;
	padding: 6px 0;
	align-items: center;
	font-size: 13px;
	flex-wrap: wrap;
}

.invitee-name {
	min-width: 80px;
	color: #333;
}

.invitee-meta {
	color: #888;
	font-size: 12px;
}

.invitee-more {
	margin-top: 6px;
	font-size: 12px;
}

.audit-badge {
	display: inline-block;
	padding: 2px 10px;
	border-radius: 4px;
	font-size: 12px;
	line-height: 1.4;
	font-weight: 500;
}

.audit-badge-pending { background: #fff7e6; color: #ff9500; border: 1px solid #ffe7ba; }
.audit-badge-approved { background: #f0f9eb; color: #19be6b; border: 1px solid #c8e6b2; }
.audit-badge-rejected { background: #fef0f0; color: #dd524d; border: 1px solid #fbc4c4; }
.audit-badge-closed { background: #f5f5f5; color: #999; border: 1px solid #e5e5e5; }

.admin-text-primary { color: #2979ff; }
.admin-text-success { color: #19be6b; }
.admin-text-danger { color: #dd524d; }
.admin-text-muted { color: #999; }

.link {
	color: #2979ff;
	cursor: pointer;
}

.wechat-field {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.highlight-mobile {
	font-family: Menlo, Consolas, monospace;
	font-size: 16px;
	font-weight: 700;
	color: #f56c6c;
	letter-spacing: 1px;
}

.wechat-source {
	font-size: 11px;
}

.copy-btn {
	padding: 2px 10px;
	font-size: 12px;
	color: #2979ff;
	border: 1px solid #2979ff;
	border-radius: 4px;
	cursor: pointer;
	user-select: none;
	line-height: 1.4;
}

.copy-btn:hover {
	background: #2979ff;
	color: #fff;
}

.call-btn {
	color: #19be6b;
	border-color: #19be6b;
}

.call-btn:hover {
	background: #19be6b;
	color: #fff;
}
</style>
