<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">家长招募审核</text>
				<text class="admin-page-sub">卡片视图集中处理待办；通过后教师端广场可见</text>
			</view>
			<view class="admin-page-actions">
				<input
					class="search-input"
					type="text"
					v-model="keyword"
					placeholder="搜索学生姓名/招募ID/家长ID"
					@confirm="onSearch"
				/>
				<button class="uni-button" size="mini" type="default" @click="onSearch">搜索</button>
				<button class="uni-button" size="mini" type="default" @click="refresh">刷新</button>
			</view>
		</view>

		<view class="admin-page">
			<!-- 概览 KPI -->
			<view class="admin-metric-row">
				<view class="admin-metric admin-metric-primary kpi-click" @click="onAuditTab('all')">
					<text class="admin-metric-label">全部招募</text>
					<text class="admin-metric-value">{{ kpi.total }}</text>
					<text class="admin-metric-sub">点击筛选</text>
				</view>
				<view class="admin-metric admin-metric-warning kpi-click" @click="onAuditTab('pending')">
					<text class="admin-metric-label">待审核（在招）</text>
					<text class="admin-metric-value">{{ kpi.pending }}</text>
					<text class="admin-metric-sub">与首页待审口径一致</text>
				</view>
				<view class="admin-metric admin-metric-success kpi-click" @click="onAuditTab('approved')">
					<text class="admin-metric-label">已通过审核</text>
					<text class="admin-metric-value">{{ kpi.approved }}</text>
					<text class="admin-metric-sub">累计</text>
				</view>
				<view class="admin-metric admin-metric-danger kpi-click" @click="onAuditTab('rejected')">
					<text class="admin-metric-label">已拒绝</text>
					<text class="admin-metric-value">{{ kpi.rejected }}</text>
					<text class="admin-metric-sub">累计</text>
				</view>
				<view class="admin-metric admin-metric-info kpi-click" @click="onAuditTab('closed')">
					<text class="admin-metric-label">已下架</text>
					<text class="admin-metric-value">{{ kpi.closed }}</text>
					<text class="admin-metric-sub">业务状态 closed</text>
				</view>
			</view>

			<!-- Tab -->
			<view class="admin-filter-bar">
				<text class="admin-filter-label">筛选：</text>
				<view
					v-for="t in auditTabs"
					:key="t.value"
					class="admin-tab-pill"
					:class="{ active: auditFilter === t.value }"
					@click="onAuditTab(t.value)"
				>
					<text>{{ t.label }}</text>
					<text class="tab-count">{{ tabCount(t.value) }}</text>
				</view>
			</view>

			<view v-if="loading" class="admin-card">
				<view class="admin-empty">加载中...</view>
			</view>
			<view v-else-if="!list.length" class="admin-card">
				<view class="admin-empty">暂无数据</view>
			</view>
			<view v-else class="card-list">
				<view v-for="item in list" :key="item._id" class="recruit-card admin-card">
					<view class="card-top">
						<view class="title-row">
							<text class="recruit-title">{{ parentLabel(item) }}</text>
							<text class="audit-badge" :class="auditBadgeClass(item.audit_status)">{{ auditText(item) }}</text>
							<text class="status-chip" :class="'status-' + (item.status || 'open')">{{ statusText(item.status) }}</text>
						</view>
						<text class="recruit-id admin-text-muted">ID {{ item._id }}</text>
					</view>

					<view class="meta-grid">
						<view class="meta-item">
							<text class="meta-label">学生姓名</text>
							<text class="meta-val">{{ item.student_name || '—' }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">科目 / 年级</text>
							<text class="meta-val">{{ item.subject || '—' }} · {{ item.student_grade || '—' }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">孩子性别</text>
							<text class="meta-val">{{ studentGenderText(item.student_gender) }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">授课方式</text>
							<text class="meta-val">{{ lessonModeText(item.lesson_mode) }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">招募金额</text>
							<text class="meta-val">{{ budgetText(item) }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">预计信息费</text>
							<text class="meta-val">{{ infoFeeText(item) }}</text>
						</view>
						<view class="meta-item">
							<text class="meta-label">家长 ID</text>
							<text class="meta-val meta-mono">{{ item.parent_id || '—' }}</text>
						</view>
					</view>

					<view v-if="item.goal" class="desc-block">
						<text class="desc-label">辅导目标</text>
						<text class="desc-text">{{ truncate(item.goal, 120) }}</text>
					</view>
					<view v-if="item.remark" class="desc-block">
						<text class="desc-label">补充说明</text>
						<text class="desc-text">{{ truncate(item.remark, 120) }}</text>
					</view>

					<view class="card-foot">
						<view class="foot-left">
							<text class="admin-text-muted">发布 {{ formatTime(item.create_time) }}</text>
							<text class="foot-dot">·</text>
							<text class="admin-text-primary">响应 {{ item.response_count || 0 }}</text>
						</view>
						<view class="admin-btn-group">
							<button class="uni-button" size="mini" type="default" @click="goDetail(item._id)">详情</button>
							<button
								v-if="item.status === 'open' && item.audit_status !== 'approved'"
								class="uni-button"
								size="mini"
								type="primary"
								@click="approve(item._id)"
							>通过</button>
							<button
								v-if="item.status === 'open' && item.audit_status !== 'approved'"
								class="uni-button"
								size="mini"
								type="warn"
								@click="reject(item._id)"
							>拒绝</button>
							<button
								v-if="item.status === 'open'"
								class="uni-button"
								size="mini"
								type="warn"
								@click="forceClose(item._id)"
							>下架</button>
						</view>
					</view>
				</view>
			</view>

			<view class="uni-pagination-box pagination-wrap">
				<uni-pagination show-icon :page-size="pageSize" v-model="page" :total="total" @change="onPage" />
			</view>
		</view>

		<!-- #ifndef H5 -->
		<fix-window />
		<!-- #endif -->
	</view>
</template>

<script>
import { requireAuditAccess } from '@/js_sdk/utils/requireAuditAccess.js'
import { PERMISSION } from '@/js_sdk/utils/adminAccess.js'
export default {
	data() {
		return {
			list: [],
			page: 1,
			pageSize: 20,
			total: 0,
			loading: false,
			keyword: '',
			auditFilter: 'all',
			kpi: {
				total: 0,
				pending: 0,
				approved: 0,
				rejected: 0,
				closed: 0
			},
			auditTabs: [
				{ label: '全部', value: 'all' },
				{ label: '待审核', value: 'pending' },
				{ label: '已通过', value: 'approved' },
				{ label: '已拒绝', value: 'rejected' },
				{ label: '已下架', value: 'closed' }
			]
		}
	},
	onLoad() {
		if (!requireAuditAccess(this, PERMISSION.AUDIT_RECRUITMENT)) return
		this.refresh()
	},
	methods: {
		tabCount(val) {
			if (val === 'all') return this.kpi.total
			return this.kpi[val] != null ? this.kpi[val] : 0
		},
		async refresh() {
			await Promise.all([this.loadKpi(), this.load()])
		},
		async loadKpi() {
			try {
				const rc = uniCloud.importObject('recruitment-center', { customUI: true })
				const res = await rc.adminRecruitmentKpi()
				if (res.code === 0 && res.data) {
					this.kpi = {
						total: res.data.total || 0,
						pending: res.data.pending || 0,
						approved: res.data.approved || 0,
						rejected: res.data.rejected || 0,
						closed: res.data.closed || 0
					}
				}
			} catch (e) {
				// ignore
			}
		},
		parentLabel(item) {
			const name = String((item && item.student_name) || '').trim()
			if (name) return name + '家长'
			if (item && item.parent_label) return item.parent_label
			return '家长'
		},
		studentGenderText(gender) {
			if (gender === 'male' || gender === 1 || gender === '1') return '男孩'
			if (gender === 'female' || gender === 2 || gender === '2') return '女孩'
			return '未填'
		},
		lessonModeText(m) {
			if (m === 'online') return '线上'
			if (m === 'offline') return '线下'
			return m || '—'
		},
		budgetText(item) {
			const min = Number(item && item.budget_min)
			const max = Number(item && item.budget_max)
			const hasMin = Number.isFinite(min) && min > 0
			const hasMax = Number.isFinite(max) && max > 0
			if (hasMin && hasMax) return `${min} - ${max} 元/小时`
			if (hasMin) return `${min} 元/小时起`
			if (hasMax) return `最高 ${max} 元/小时`
			return '未填写'
		},
		infoFeeText(item) {
			const min = Number(item && item.budget_min)
			if (!Number.isFinite(min) || min <= 0) return '—'
			return `¥${(min * 2).toFixed(2)}（下限×2小时）`
		},
		statusText(s) {
			if (s === 'open') return '在招'
			if (s === 'closed') return '已下架'
			if (s === 'expired') return '已过期'
			return s || '—'
		},
		auditText(item) {
			const a = item && item.audit_status
			if (a === 'pending' || !a) return '待审核'
			if (a === 'approved') return '已通过'
			if (a === 'rejected') return '已拒绝'
			return '待审核'
		},
		auditBadgeClass(a) {
			if (a === 'approved') return 'audit-badge-approved'
			if (a === 'rejected') return 'audit-badge-rejected'
			return 'audit-badge-pending'
		},
		truncate(s, n) {
			const t = String(s || '')
			if (t.length <= n) return t
			return t.slice(0, n) + '…'
		},
		formatTime(ts) {
			if (!ts) return '—'
			const d = new Date(Number(ts))
			if (isNaN(d.getTime())) return '—'
			const p = (x) => String(x).padStart(2, '0')
			return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
		},
		onAuditTab(v) {
			this.auditFilter = v
			this.page = 1
			this.load()
		},
		onSearch() {
			this.page = 1
			this.load()
		},
		async load() {
			this.loading = true
			try {
				const rc = uniCloud.importObject('recruitment-center', { customUI: true })
				const payload = { page: this.page, pageSize: this.pageSize }
				const kw = (this.keyword || '').trim()
				if (kw) payload.keyword = kw
				if (this.auditFilter === 'closed') {
					payload.status = 'closed'
				} else if (this.auditFilter !== 'all') {
					payload.audit_status = this.auditFilter
				}
				const res = await rc.adminList(payload)
				if (res.code !== 0) {
					uni.showModal({ content: res.message || '加载失败', showCancel: false })
					return
				}
				this.list = res.data.list || []
				this.total = res.data.pagination?.total || 0
			} finally {
				this.loading = false
			}
		},
		onPage(e) {
			this.page = e.current
			this.load()
		},
		goDetail(id) {
			uni.navigateTo({ url: './detail?id=' + id })
		},
		approve(id) {
			uni.showModal({
				title: '确认通过',
				content: '通过后教师端可见该招募，是否继续？',
				success: async (r) => {
					if (!r.confirm) return
					const rc = uniCloud.importObject('recruitment-center', { customUI: true })
					const res = await rc.adminAuditApprove({ recruitment_id: id })
					uni.showToast({ title: res.message || (res.code === 0 ? '已通过' : '失败'), icon: 'none' })
					if (res.code === 0) this.refresh()
				}
			})
		},
		reject(id) {
			uni.showModal({
				title: '拒绝原因',
				editable: true,
				placeholderText: '选填，将写入审核备注',
				success: async (r) => {
					if (!r.confirm) return
					const rc = uniCloud.importObject('recruitment-center', { customUI: true })
					const res = await rc.adminAuditReject({ recruitment_id: id, audit_remark: r.content || '' })
					uni.showToast({ title: res.message || (res.code === 0 ? '已拒绝' : '失败'), icon: 'none' })
					if (res.code === 0) this.refresh()
				}
			})
		},
		forceClose(id) {
			uni.showModal({
				title: '下架招募',
				content: '下架后该条将不再在广场展示，确定？',
				success: async (r) => {
					if (!r.confirm) return
					const rc = uniCloud.importObject('recruitment-center', { customUI: true })
					const res = await rc.adminForceClose({ recruitment_id: id })
					uni.showToast({ title: res.message || (res.code === 0 ? '已下架' : '失败'), icon: 'none' })
					if (res.code === 0) this.refresh()
				}
			})
		}
	}
}
</script>

<style scoped>
.search-input {
	width: 220px;
	height: 30px;
	padding: 0 10px;
	border: 1px solid #dcdfe6;
	border-radius: 4px;
	font-size: 13px;
	margin-right: 8px;
}
.kpi-click {
	cursor: pointer;
	transition: box-shadow 0.15s ease, transform 0.1s ease;
}
.kpi-click:active {
	transform: scale(0.99);
}

.tab-count {
	margin-left: 6px;
	padding: 1px 7px;
	border-radius: 999px;
	font-size: 11px;
	background: rgba(0, 0, 0, 0.06);
}
.admin-tab-pill.active .tab-count {
	background: rgba(255, 255, 255, 0.25);
}

.card-list {
	display: flex;
	flex-direction: column;
	gap: 0;
}

.recruit-card {
	margin-bottom: 14px;
}

.card-top {
	margin-bottom: 12px;
}

.title-row {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.recruit-title {
	font-size: 16px;
	font-weight: 600;
	color: #222;
}

.recruit-id {
	display: block;
	margin-top: 6px;
	font-size: 11px;
}

.status-chip {
	font-size: 11px;
	padding: 2px 8px;
	border-radius: 4px;
	background: #f5f5f5;
	color: #666;
	border: 1px solid #e8e8e8;
}

.status-open {
	background: #f0f9eb;
	color: #19be6b;
	border-color: #c8e6b2;
}

.status-closed,
.status-expired {
	background: #f5f5f5;
	color: #999;
}

.meta-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 10px 16px;
	margin-bottom: 12px;
}

@media (min-width: 900px) {
	.meta-grid {
		grid-template-columns: repeat(4, 1fr);
	}
}

.meta-label {
	display: block;
	font-size: 11px;
	color: #999;
	margin-bottom: 4px;
}

.meta-val {
	font-size: 13px;
	color: #333;
	word-break: break-all;
}

.meta-mono {
	font-family: ui-monospace, monospace;
	font-size: 12px;
}

.desc-block {
	margin-bottom: 10px;
	padding: 10px 12px;
	background: #fafafa;
	border-radius: 8px;
	border: 1px solid #f0f0f0;
}

.desc-label {
	display: block;
	font-size: 11px;
	color: #999;
	margin-bottom: 4px;
}

.desc-text {
	font-size: 13px;
	color: #555;
	line-height: 1.5;
}

.card-foot {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	align-items: center;
	gap: 10px;
	padding-top: 12px;
	border-top: 1px solid #f0f0f0;
}

.foot-left {
	font-size: 12px;
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
}

.foot-dot {
	color: #ccc;
}

.pagination-wrap {
	margin-top: 8px;
	margin-bottom: 24px;
}
</style>
