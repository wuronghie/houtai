<!--
 * 页面名称：教师审核专区
 * 路由路径：pages/audit/teachers
 * 页面功能：
 *   1. 集中处理教师资料审核：待审核 / 已通过 / 已驳回 / 全部
 *   2. 支持关键字搜索（姓名/手机号）+ 科目筛选 + 排序
 *   3. 支持批量通过、逐条通过/驳回（带审核意见）
 *   4. 审核结果通过 teacher-message 云对象通知教师
 *
 * 数据源：
 *   - teacher-profiles：主表，audit_status/audit_comment/is_verified/available
 *   - uni-id-users：关联取 mobile/nickname/create_time
-->
<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">教师审核</text>
				<text class="admin-page-sub">集中处理教师资料审核，支持批量通过、驳回意见记录</text>
			</view>
			<view class="admin-page-actions">
				<button class="uni-button" size="mini" @click="refresh">刷新</button>
				<button class="uni-button" size="mini" type="default" @click="goLegacy">兼容旧版审核</button>
			</view>
		</view>
		<view class="admin-page">
			<!-- KPI -->
			<view class="admin-metric-row admin-metric-row-4">
				<view class="admin-metric admin-metric-warning kpi-clickable" @click="changeTab('pending')">
					<text class="admin-metric-label">待审核</text>
					<text class="admin-metric-value">{{ kpi.pending }}</text>
					<text class="admin-metric-sub">点击查看</text>
				</view>
				<view class="admin-metric admin-metric-success kpi-clickable" @click="changeTab('approved')">
					<text class="admin-metric-label">已通过</text>
					<text class="admin-metric-value">{{ kpi.approved }}</text>
					<text class="admin-metric-sub">点击查看</text>
				</view>
				<view class="admin-metric admin-metric-danger kpi-clickable" @click="changeTab('rejected')">
					<text class="admin-metric-label">已驳回</text>
					<text class="admin-metric-value">{{ kpi.rejected }}</text>
					<text class="admin-metric-sub">点击查看</text>
				</view>
				<view class="admin-metric admin-metric-info kpi-clickable" @click="changeTab('all')">
					<text class="admin-metric-label">全部教师资料</text>
					<text class="admin-metric-value">{{ kpi.total }}</text>
					<text class="admin-metric-sub">点击查看</text>
				</view>
			</view>

			<!-- 筛选条 -->
			<view class="admin-filter-bar">
				<view class="tab-group">
					<view v-for="t in tabs" :key="t.key" class="admin-tab-pill"
						:class="{ active: activeTab === t.key }" @click="changeTab(t.key)">
						<text>{{ t.label }}</text>
						<text v-if="kpi[t.key] != null" class="tab-count">{{ kpi[t.key] }}</text>
					</view>
				</view>
				<view class="search-group">
					<input v-model.trim="filter.keyword" class="filter-input" placeholder="搜索姓名 / 昵称 / 用户名 / 手机号"
						@confirm="loadList" />
					<select v-model="filter.subject" class="filter-select" @change="loadList">
						<option value="">全部科目</option>
						<option v-for="s in subjectOptions" :key="s" :value="s">{{ s }}</option>
					</select>
					<select v-model="filter.sort" class="filter-select" @change="loadList">
						<option value="update_time_desc">最近更新</option>
						<option value="create_time_desc">最近注册</option>
						<option value="hourly_rate_desc">课时费高→低</option>
						<option value="hourly_rate_asc">课时费低→高</option>
					</select>
					<button class="uni-button" size="mini" type="default" @click="resetFilter">重置</button>
					<button class="uni-button" size="mini" type="primary" @click="loadList">搜索</button>
				</view>
			</view>

			<!-- 批量操作条 -->
			<view v-if="selectedIds.length" class="bulk-bar">
				<text>已选 <text class="admin-text-primary">{{ selectedIds.length }}</text> 条</text>
				<button class="uni-button" size="mini" type="primary" @click="batchApprove">批量通过</button>
				<button class="uni-button" size="mini" @click="clearSelection">清空选择</button>
			</view>

			<!-- 列表 -->
			<view v-if="loading" class="admin-card">
				<view class="admin-empty">加载中...</view>
			</view>
			<view v-else-if="!list.length" class="admin-card">
				<view class="admin-empty">暂无{{ currentTabLabel }}的教师</view>
			</view>
			<view v-else class="list-wrap">
				<view v-for="item in list" :key="item._id" class="teacher-card admin-card"
					:class="{ 'is-selected': selectedIds.includes(item._id) }">
					<view class="card-head">
						<checkbox :checked="selectedIds.includes(item._id)" class="select-check"
							@click.stop="toggleSelect(item._id)"></checkbox>
						<view class="avatar-wrap">
							<image class="teacher-avatar" :src="displayImageUrl(item.avatar, defaultAvatar)" mode="aspectFill"
								@click.stop="previewImages([displayImageUrl(item.avatar, defaultAvatar)], 0)" />
							<text v-if="!item.avatar" class="avatar-missing">未上传</text>
						</view>
						<view class="teacher-brief">
							<view class="brief-row">
								<text class="teacher-name">{{ item.display_name || '未填写姓名' }}</text>
								<text v-if="item.gender" class="gender-badge" :class="'gender-' + item.gender">{{
									genderText(item.gender) }}</text>
								<text v-else class="gender-badge gender-unknown">性别未填</text>
								<text class="audit-badge" :class="'audit-badge-' + (item.audit_status || 'closed')">{{
									auditStatusText(item.audit_status) }}</text>
							</view>
							<view class="brief-row sub">
								<text v-if="item.contact_mobile" class="mobile">
									<text class="iconfont">📱</text> {{ item.contact_mobile }}
								</text>
								<text v-else class="mobile-missing">未填联系手机号</text>
								<text v-if="item.user_mobile && item.user_mobile !== item.contact_mobile" class="mobile-sub">账号绑定：{{
									item.user_mobile }}</text>
								<text class="update-time">{{ formatDate(item.update_time || item.create_time) }}</text>
							</view>
						</view>
						<view class="card-actions">
							<button class="uni-button" size="mini" @click.stop="openDetail(item)">详情</button>
							<button class="uni-button" size="mini" type="primary"
								:disabled="item.audit_status === 'approved'"
								@click.stop="promptAudit(item, true)">通过</button>
							<button class="uni-button" size="mini" type="warn"
								:disabled="item.audit_status === 'rejected'"
								@click.stop="promptAudit(item, false)">驳回</button>
						</view>
					</view>

					<view class="card-body">
						<view class="body-col">
							<text class="body-label">教学科目</text>
							<text class="body-value">{{ (item.subjects || []).join('、') || '-' }}</text>
						</view>
						<view class="body-col">
							<text class="body-label">适合年级</text>
							<text class="body-value">{{ (item.grades || []).join('、') || '-' }}</text>
						</view>
						<view class="body-col">
							<text class="body-label">课时费</text>
							<text class="body-value admin-text-primary strong">¥{{ item.hourly_rate || 0 }}/小时</text>
						</view>
						<view class="body-col">
							<text class="body-label">教龄</text>
							<text class="body-value">{{ getExperienceYears(item) }} 年</text>
						</view>
						<view class="body-col">
							<text class="body-label">是否在读</text>
							<text class="body-value">{{ item.school || '-' }}</text>
						</view>
						<view class="body-col">
							<text class="body-label">资历</text>
							<text class="body-value">{{ item.experience || '-' }}</text>
						</view>
					</view>

					<view v-if="item.introduction" class="card-intro">
						<text class="body-label">自我介绍</text>
						<text class="intro-text">{{ item.introduction }}</text>
					</view>

					<view class="card-qualification">
						<text class="body-label">资质证书（{{ extractImages(item.qualifications).length }}张）</text>
						<view v-if="extractImages(item.qualifications).length" class="qual-imgs">
							<image v-for="(url, idx) in extractImages(item.qualifications)" :key="idx" :src="url"
								mode="aspectFill" class="qual-img"
								@click.stop="previewImages(extractImages(item.qualifications), idx)" />
						</view>
						<text v-else class="admin-text-muted">未上传资质证书</text>
					</view>

					<view v-if="item.audit_comment" class="card-audit-comment">
						<text class="body-label">上次审核意见</text>
						<text class="audit-comment-text">{{ item.audit_comment }}</text>
					</view>
				</view>

				<!-- 分页 -->
				<view class="pagination-row">
					<button class="uni-button" size="mini" :disabled="page.current <= 1"
						@click="changePage(page.current - 1)">上一页</button>
					<text class="page-info">第 {{ page.current }} / {{ page.totalPages }} 页（共 {{ page.total }} 条）</text>
					<button class="uni-button" size="mini" :disabled="page.current >= page.totalPages"
						@click="changePage(page.current + 1)">下一页</button>
				</view>
			</view>
		</view>

		<!-- 详情弹窗 -->
		<view v-if="detailVisible" class="modal-mask" @click.self="closeDetail">
			<view class="modal-box">
				<view class="modal-header">
					<text class="modal-title">教师资料详情</text>
					<text class="modal-close" @click="closeDetail">×</text>
				</view>
				<scroll-view scroll-y class="modal-body">
					<view v-if="detailLoading" class="admin-empty">加载中...</view>
					<view v-else-if="detailData" class="detail-content">
						<view class="detail-hero">
							<view class="avatar-wrap">
								<image class="detail-avatar" :src="displayImageUrl(detailData.avatar, defaultAvatar)" mode="aspectFill"
									@click.stop="previewImages([detailData.avatar], 0)" />
								<text v-if="!detailData.avatar" class="avatar-missing">未上传</text>
							</view>
							<view class="detail-hero-info">
								<view class="detail-name-row">
									<text class="detail-name">{{ detailData.display_name || '未填写姓名' }}</text>
									<text v-if="detailData.gender" class="gender-badge" :class="'gender-' + detailData.gender">{{
										genderText(detailData.gender) }}</text>
									<text v-else class="gender-badge gender-unknown">性别未填</text>
									<text class="audit-badge"
										:class="'audit-badge-' + (detailData.audit_status || 'closed')">{{
											auditStatusText(detailData.audit_status) }}</text>
								</view>
								<text class="detail-meta">ID: {{ detailData.teacher_id }}</text>
								<text v-if="detailData.contact_mobile" class="detail-meta">
									联系手机：{{ detailData.contact_mobile }}
									<text class="link-btn" @click="copyText(detailData.contact_mobile, '手机号')">复制</text>
									<text class="link-btn green" @click="callMobile(detailData.contact_mobile)">拨号</text>
								</text>
								<text v-else class="detail-meta admin-text-danger">联系手机：未填写</text>
								<text v-if="detailData.user_mobile" class="detail-meta">账号手机：{{ detailData.user_mobile }}</text>
							</view>
						</view>

						<view class="detail-grid">
							<view class="detail-item"><text class="detail-item-label">教学科目</text><text class="detail-item-value">{{
								(detailData.subjects || []).join('、') || '-' }}</text></view>
							<view class="detail-item"><text class="detail-item-label">适合年级</text><text class="detail-item-value">{{
								(detailData.grades || []).join('、') || '-' }}</text></view>
							<view class="detail-item"><text class="detail-item-label">课时费</text><text class="detail-item-value admin-text-primary strong">¥{{
								detailData.hourly_rate || 0 }}/小时</text></view>
							<view class="detail-item"><text class="detail-item-label">教龄</text><text class="detail-item-value">{{
								getExperienceYears(detailData) }} 年</text></view>
							<view class="detail-item"><text class="detail-item-label">是否在读</text><text class="detail-item-value">{{
								detailData.school || '-' }}</text></view>
							<view class="detail-item"><text class="detail-item-label">资历</text><text class="detail-item-value">{{
								detailData.experience || '-' }}</text></view>
							<view class="detail-item full"><text class="detail-item-label">标签</text>
								<view class="tags-wrap">
									<text v-for="(t, i) in (detailData.tags || [])" :key="i" class="tag-pill">{{ t }}</text>
									<text v-if="!(detailData.tags || []).length" class="admin-text-muted">-</text>
								</view>
							</view>
							<view class="detail-item full">
								<text class="detail-item-label">自我介绍</text>
								<text class="detail-item-value intro">{{ detailData.introduction || '-' }}</text>
							</view>
						</view>

						<view class="detail-qualification">
							<text class="body-label">资质证书 / 学历证明</text>
							<view v-if="extractImages(detailData.qualifications).length" class="qual-imgs">
								<image v-for="(url, idx) in extractImages(detailData.qualifications)" :key="idx" :src="url"
									mode="aspectFill" class="qual-img-lg"
									@click.stop="previewImages(extractImages(detailData.qualifications), idx)" />
							</view>
							<text v-else class="admin-text-muted">未上传</text>
						</view>

						<view v-if="detailData.audit_comment" class="detail-audit-history">
							<text class="body-label">上次审核意见</text>
							<text class="audit-comment-text">{{ detailData.audit_comment }}</text>
						</view>
					</view>
				</scroll-view>
				<view class="modal-footer">
					<textarea v-model="auditComment" class="audit-input" placeholder="审核意见（驳回时建议填写原因）" maxlength="200" />
					<view class="modal-btn-row">
						<button class="uni-button" @click="closeDetail">取消</button>
						<button class="uni-button" type="warn" :disabled="auditing" @click="doAuditFromModal(false)">驳回</button>
						<button class="uni-button" type="primary" :disabled="auditing" @click="doAuditFromModal(true)">通过</button>
					</view>
				</view>
			</view>
		</view>

		<!-- #ifndef H5 -->
		<fix-window />
		<!-- #endif -->
	</view>
</template>

<script>
import { resolveUserIdsByKeyword } from '../../js_sdk/utils/userSearch.js'
import { displayImageUrl } from '../../js_sdk/utils/cloudFile.js'
import { requireAuditAccess } from '@/js_sdk/utils/requireAuditAccess.js'
import { PERMISSION } from '@/js_sdk/utils/adminAccess.js'

const db = uniCloud.database()
const dbCmd = db.command

const SUBJECT_OPTIONS = ['语文', '数学', '英语', '物理', '化学', '生物', '历史', '地理', '政治', '其他']
const DEFAULT_AVATAR = 'https://mp-3f19c4ed-de4c-4e24-8b06-6e6b31427dd7.cdn.bspapp.com/cloudstorage/default-avatar.png'

export default {
	name: 'AuditTeachers',
	data() {
		return {
			defaultAvatar: DEFAULT_AVATAR,
			subjectOptions: SUBJECT_OPTIONS,
			activeTab: 'pending',
			tabs: [
				{ key: 'pending', label: '待审核' },
				{ key: 'approved', label: '已通过' },
				{ key: 'rejected', label: '已驳回' },
				{ key: 'all', label: '全部' }
			],
			kpi: { pending: 0, approved: 0, rejected: 0, total: 0 },
			filter: {
				keyword: '',
				subject: '',
				sort: 'update_time_desc'
			},
			nameSearchUserIds: [],
			loading: false,
			list: [],
			selectedIds: [],
			page: { current: 1, size: 10, total: 0, totalPages: 1 },
			detailVisible: false,
			detailLoading: false,
			detailData: null,
			auditComment: '',
			auditing: false
		}
	},
	computed: {
		currentTabLabel() {
			const t = this.tabs.find(x => x.key === this.activeTab)
			return t ? t.label : ''
		}
	},
	onLoad(options) {
		if (!requireAuditAccess(this, PERMISSION.AUDIT_TEACHER)) return
		if (options && options.status && ['pending', 'approved', 'rejected', 'all'].indexOf(options.status) >= 0) {
			this.activeTab = options.status
		}
		this.loadAll()
	},
	methods: {
		displayImageUrl,
		auditStatusText(status) {
			if (status === 'approved') return '已通过'
			if (status === 'rejected') return '已驳回'
			if (status === 'pending') return '待审核'
			return '未提交'
		},
		genderText(gender) {
			if (gender === 'male') return '男'
			if (gender === 'female') return '女'
			return '未填'
		},
		getExperienceYears(item) {
			if (!item) return 0
			const te = item.teaching_experience
			if (te && typeof te === 'object' && te.years) return Number(te.years) || 0
			if (typeof te === 'number') return te
			return 0
		},
		extractImages(qualifications) {
			if (!Array.isArray(qualifications)) return []
			const arr = []
			qualifications.forEach(q => {
				if (!q) return
				if (typeof q === 'string') arr.push(q)
				else if (q.image) arr.push(q.image)
				else if (Array.isArray(q.images)) arr.push(...q.images.filter(Boolean))
			})
			return arr.filter(Boolean).map(url => displayImageUrl(url)).filter(Boolean)
		},
		formatDate(t) {
			if (!t) return '-'
			const d = new Date(Number(t))
			if (isNaN(d.getTime())) return '-'
			const pad = n => (n < 10 ? '0' + n : '' + n)
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
		},
		getResultList(res) {
			if (!res) return []
			if (Array.isArray(res.data)) return res.data
			if (res.result && Array.isArray(res.result.data)) return res.result.data
			return []
		},
		buildWhere() {
			const conds = {}
			if (this.activeTab === 'pending') {
				// 兼容未设置 audit_status 的老数据：视作待审
				conds.audit_status = dbCmd.in(['pending', null])
			} else if (this.activeTab === 'approved') {
				conds.audit_status = 'approved'
			} else if (this.activeTab === 'rejected') {
				conds.audit_status = 'rejected'
			}
			if (this.filter.subject) {
				conds.subjects = this.filter.subject
			}
			if (this.filter.keyword) {
				const kw = this.filter.keyword
				const reg = new RegExp(this.escapeReg(kw), 'i')
				const orConds = [
					{ display_name: reg },
					{ real_name: reg },
					{ contact_mobile: reg },
					{ teacher_id: reg }
				]
				if (this.nameSearchUserIds.length) {
					orConds.push({ teacher_id: dbCmd.in(this.nameSearchUserIds) })
				}
				conds._keywordOr = dbCmd.or(orConds)
			}
			return conds
		},
		finalizeWhere(conds) {
			// 把 _keywordOr 标记转成真正的 dbCmd.and 结构（与其他 AND 条件组合）
			if (!conds._keywordOr) return conds
			const { _keywordOr, ...rest } = conds
			const keys = Object.keys(rest)
			if (!keys.length) return _keywordOr
			return dbCmd.and([rest, _keywordOr])
		},
		escapeReg(s) {
			return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
		},
		async resolveKeywordUserIds() {
			const kw = String(this.filter.keyword || '').trim()
			if (!kw) {
				this.nameSearchUserIds = []
				return
			}
			this.nameSearchUserIds = await resolveUserIdsByKeyword(kw, { includeTeacherProfiles: false })
		},
		getOrderBy() {
			switch (this.filter.sort) {
				case 'create_time_desc': return 'create_time desc'
				case 'hourly_rate_desc': return 'hourly_rate desc'
				case 'hourly_rate_asc': return 'hourly_rate asc'
				case 'update_time_desc':
				default: return 'update_time desc'
			}
		},
		changeTab(key) {
			if (this.activeTab === key) return
			this.activeTab = key
			this.page.current = 1
			this.selectedIds = []
			this.loadList()
		},
		resetFilter() {
			this.filter.keyword = ''
			this.filter.subject = ''
			this.filter.sort = 'update_time_desc'
			this.page.current = 1
			this.loadList()
		},
		changePage(p) {
			if (p < 1 || p > this.page.totalPages) return
			this.page.current = p
			this.loadList(false)
		},
		refresh() {
			this.loadAll()
		},
		async loadAll() {
			this.loading = true
			try {
				await Promise.all([this.loadKpi(), this.loadList(false)])
			} finally {
				this.loading = false
			}
		},
		async loadKpi() {
			try {
				const [p, a, r, t] = await Promise.all([
					db.collection('teacher-profiles').where({ audit_status: dbCmd.in(['pending', null]) }).count(),
					db.collection('teacher-profiles').where({ audit_status: 'approved' }).count(),
					db.collection('teacher-profiles').where({ audit_status: 'rejected' }).count(),
					db.collection('teacher-profiles').count()
				])
				this.kpi = {
					pending: (p.result && p.result.total) || p.total || 0,
					approved: (a.result && a.result.total) || a.total || 0,
					rejected: (r.result && r.result.total) || r.total || 0,
					total: (t.result && t.result.total) || t.total || 0
				}
			} catch (err) {
				console.warn('[audit.teachers] loadKpi 失败', err)
			}
		},
		async loadList(withLoading = true) {
			if (withLoading) this.loading = true
			try {
				await this.resolveKeywordUserIds()
				const where = this.finalizeWhere(this.buildWhere())
				const orderBy = this.getOrderBy()
				const countRes = await db.collection('teacher-profiles').where(where).count()
				const total = (countRes.result && countRes.result.total) || countRes.total || 0
				const totalPages = Math.max(1, Math.ceil(total / this.page.size))
				if (this.page.current > totalPages) this.page.current = totalPages

				const listRes = await db.collection('teacher-profiles')
					.where(where)
					.orderBy(orderBy)
					.skip((this.page.current - 1) * this.page.size)
					.limit(this.page.size)
					.get()

				let list = this.getResultList(listRes)
				// 关联 uni-id-users 取 mobile/nickname
				const teacherIds = list.map(x => x.teacher_id).filter(Boolean)
				if (teacherIds.length) {
					try {
						const userRes = await db.collection('uni-id-users')
							.where({ _id: dbCmd.in(teacherIds) })
							.field({ _id: true, mobile: true, nickname: true })
							.limit(teacherIds.length)
							.get()
						const userMap = {}
						this.getResultList(userRes).forEach(u => {
							if (u && u._id) userMap[u._id] = u
						})
						list = list.map(item => {
							const u = userMap[item.teacher_id] || {}
							return {
								...item,
								user_mobile: u.mobile || '',
								user_nickname: u.nickname || ''
							}
						})
					} catch (err) {
						console.warn('[audit.teachers] 关联 uni-id-users 失败', err)
					}
				}

				this.list = list
				this.page.total = total
				this.page.totalPages = totalPages
			} catch (err) {
				console.error('[audit.teachers] loadList 失败', err)
				uni.showToast({ title: err.message || '加载失败', icon: 'none' })
			} finally {
				if (withLoading) this.loading = false
			}
		},
		toggleSelect(id) {
			const idx = this.selectedIds.indexOf(id)
			if (idx >= 0) this.selectedIds.splice(idx, 1)
			else this.selectedIds.push(id)
		},
		clearSelection() {
			this.selectedIds = []
		},
		openDetail(item) {
			this.detailVisible = true
			this.detailLoading = true
			this.auditComment = item.audit_comment || ''
			this.detailData = { ...item }
			// 再拉一次完整数据（可能当前 list 字段不全）
			db.collection('teacher-profiles').doc(item._id).get().then(res => {
				const rows = this.getResultList(res)
				if (rows.length) {
					this.detailData = {
						...rows[0],
						user_mobile: item.user_mobile || '',
						user_nickname: item.user_nickname || ''
					}
				}
			}).catch(() => { }).finally(() => { this.detailLoading = false })
		},
		closeDetail() {
			this.detailVisible = false
			this.detailData = null
			this.auditComment = ''
		},
		promptAudit(item, approve) {
			uni.showModal({
				title: approve ? '审核通过' : '审核驳回',
				placeholderText: approve ? '审核意见（可留空）' : '请填写驳回原因',
				editable: true,
				success: async (res) => {
					if (res.confirm) {
						await this.submitAudit(item, approve, res.content || '')
					}
				}
			})
		},
		async doAuditFromModal(approve) {
			if (!this.detailData) return
			if (!approve && !this.auditComment) {
				const confirmed = await new Promise(resolve => {
					uni.showModal({
						title: '提示',
						content: '驳回建议填写审核意见，确定继续？',
						success: r => resolve(!!r.confirm)
					})
				})
				if (!confirmed) return
			}
			await this.submitAudit(this.detailData, approve, this.auditComment)
			this.closeDetail()
		},
		async submitAudit(item, approve, auditComment) {
			if (!item || !item._id || !item.teacher_id) {
				uni.showToast({ title: '教师信息缺失', icon: 'none' })
				return
			}
			this.auditing = true
			uni.showLoading({ title: '提交中...', mask: true })
			try {
				const auditStatus = approve ? 'approved' : 'rejected'
				const updateData = {
					audit_status: auditStatus,
					audit_comment: auditComment || '',
					is_verified: !!approve,
					available: !!approve,
					update_time: Date.now()
				}
				await db.collection('teacher-profiles').doc(item._id).update(updateData)
				// 发消息
				try {
					const teacherMessage = uniCloud.importObject('teacher-message')
					const title = approve ? '教师信息审核通过' : '教师信息审核未通过'
					const content = approve
						? `恭喜！您的教师信息已通过平台审核。${auditComment ? '审核意见：' + auditComment : ''}`
						: `很抱歉，您的教师信息审核未通过。${auditComment ? '审核意见：' + auditComment : '请检查并完善您的信息后重新提交。'}`
					await teacherMessage.sendMessage({
						teacher_id: item.teacher_id,
						type: 'system',
						title,
						content,
						related_id: item._id,
						action_path: '/pages-teacher/profile/index'
					})
				} catch (msgErr) {
					console.warn('[audit.teachers] 审核消息发送失败', msgErr)
				}
				uni.hideLoading()
				uni.showToast({ title: approve ? '审核通过' : '已驳回', icon: 'success' })
				// 刷新列表与 KPI
				await Promise.all([this.loadKpi(), this.loadList(false)])
				this.selectedIds = this.selectedIds.filter(x => x !== item._id)
			} catch (err) {
				uni.hideLoading()
				console.error('[audit.teachers] submitAudit 失败', err)
				uni.showModal({ title: '审核失败', content: err.message || '请稍后重试', showCancel: false })
			} finally {
				this.auditing = false
			}
		},
		async batchApprove() {
			if (!this.selectedIds.length) return
			const confirmed = await new Promise(resolve => {
				uni.showModal({
					title: '批量通过',
					content: `即将批量通过 ${this.selectedIds.length} 位教师的资料，是否继续？`,
					success: r => resolve(!!r.confirm)
				})
			})
			if (!confirmed) return
			const targets = this.list.filter(x => this.selectedIds.includes(x._id))
			uni.showLoading({ title: '处理中...', mask: true })
			let ok = 0, fail = 0
			for (const item of targets) {
				try {
					await db.collection('teacher-profiles').doc(item._id).update({
						audit_status: 'approved',
						audit_comment: '批量通过',
						is_verified: true,
						available: true,
						update_time: Date.now()
					})
					try {
						const teacherMessage = uniCloud.importObject('teacher-message')
						await teacherMessage.sendMessage({
							teacher_id: item.teacher_id,
							type: 'system',
							title: '教师信息审核通过',
							content: '恭喜！您的教师信息已通过平台审核，可以开始接受学生预约了。',
							related_id: item._id,
							action_path: '/pages-teacher/profile/index'
						})
					} catch (msgErr) {
						console.warn('[audit.teachers] 批量审核消息失败', msgErr)
					}
					ok++
				} catch (err) {
					console.error('[audit.teachers] 批量通过单条失败', err)
					fail++
				}
			}
			uni.hideLoading()
			uni.showToast({ title: `通过 ${ok} 条${fail ? '，失败 ' + fail + ' 条' : ''}`, icon: ok ? 'success' : 'none' })
			this.selectedIds = []
			await Promise.all([this.loadKpi(), this.loadList(false)])
		},
		previewImages(urls, idx) {
			const arr = (urls || []).filter(Boolean)
			if (!arr.length) return
			uni.previewImage({ urls: arr, current: idx || 0 })
		},
		copyText(value, label) {
			if (!value) return
			uni.setClipboardData({
				data: String(value),
				success: () => uni.showToast({ title: (label || '') + '已复制', icon: 'success' }),
				fail: () => uni.showToast({ title: '复制失败', icon: 'none' })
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
		},
		goLegacy() {
			uni.navigateTo({ url: '/pages/teacher-profiles/list' })
		}
	}
}
</script>

<style>
.kpi-clickable {
	cursor: pointer;
	transition: transform 0.15s, box-shadow 0.15s;
}

.kpi-clickable:hover {
	transform: translateY(-1px);
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.admin-filter-bar {
	flex-direction: column;
	align-items: stretch;
	gap: 12px;
}

.tab-group {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	align-items: center;
}

.tab-count {
	margin-left: 6px;
	font-size: 11px;
	opacity: 0.85;
}

.search-group {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	align-items: center;
}

.filter-input {
	flex: 1;
	min-width: 160px;
	padding: 6px 10px;
	font-size: 13px;
	border: 1px solid #ddd;
	border-radius: 4px;
	height: 30px;
	box-sizing: border-box;
}

.filter-select {
	min-width: 140px;
	padding: 6px 8px;
	font-size: 13px;
	border: 1px solid #ddd;
	border-radius: 4px;
	height: 30px;
	background: #fff;
}

.bulk-bar {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 10px 14px;
	background: #fffbe6;
	border: 1px solid #ffe7ba;
	border-radius: 8px;
	margin-bottom: 14px;
	font-size: 13px;
}

.list-wrap {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.teacher-card {
	margin-bottom: 0;
	transition: box-shadow 0.15s, border-color 0.15s;
}

.teacher-card.is-selected {
	border-color: #2979ff;
	box-shadow: 0 2px 10px rgba(41, 121, 255, 0.12);
}

.card-head {
	display: flex;
	align-items: flex-start;
	gap: 12px;
	margin-bottom: 12px;
	flex-wrap: wrap;
}

.select-check {
	margin-top: 6px;
}

.avatar-wrap {
	position: relative;
	flex-shrink: 0;
}

.teacher-avatar {
	width: 84px;
	height: 84px;
	border-radius: 10px;
	border: 1px solid #eee;
	background: #f5f5f5;
	cursor: pointer;
	display: block;
	object-fit: cover;
}

.avatar-missing {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 2px 0;
	text-align: center;
	font-size: 10px;
	color: #fff;
	background: rgba(221, 82, 77, 0.88);
	border-radius: 0 0 10px 10px;
}

.gender-badge {
	display: inline-block;
	padding: 2px 8px;
	border-radius: 10px;
	font-size: 11px;
	line-height: 1.5;
	font-weight: 500;
}

.gender-badge.gender-male {
	background: #e6f4ff;
	color: #1677ff;
	border: 1px solid #b3d8ff;
}

.gender-badge.gender-female {
	background: #fff0f6;
	color: #eb2f96;
	border: 1px solid #ffadd2;
}

.gender-badge.gender-unknown {
	background: #f5f5f5;
	color: #999;
	border: 1px solid #e5e5e5;
}

.teacher-brief {
	flex: 1;
	min-width: 180px;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.brief-row {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
}

.brief-row.sub {
	font-size: 12px;
	color: #888;
}

.teacher-name {
	font-size: 16px;
	font-weight: 600;
	color: #222;
}

.mobile {
	font-family: Menlo, Consolas, monospace;
	color: #333;
	font-weight: 500;
}

.mobile-missing {
	color: #dd524d;
	font-size: 12px;
}

.mobile-sub {
	color: #bbb;
	font-size: 11px;
}

.update-time {
	color: #bbb;
	font-size: 11px;
	margin-left: auto;
}

.card-actions {
	display: flex;
	gap: 6px;
	flex-wrap: wrap;
	flex-shrink: 0;
}

.card-body {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 10px 16px;
	padding: 12px 0;
	border-top: 1px dashed #f0f0f0;
	border-bottom: 1px dashed #f0f0f0;
}

.body-col {
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.body-label {
	font-size: 11px;
	color: #999;
}

.body-value {
	font-size: 13px;
	color: #333;
}

.body-value.strong {
	font-weight: 700;
	font-size: 14px;
}

.card-intro {
	margin-top: 10px;
	padding: 8px 10px;
	background: #fafafa;
	border-radius: 6px;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.intro-text {
	font-size: 13px;
	color: #555;
	line-height: 1.6;
	white-space: pre-wrap;
}

.card-qualification {
	margin-top: 10px;
}

.qual-imgs {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	margin-top: 6px;
}

.qual-img {
	width: 80px;
	height: 80px;
	border-radius: 6px;
	border: 1px solid #eee;
	background: #f5f5f5;
	cursor: pointer;
}

.qual-img-lg {
	width: 140px;
	height: 140px;
	border-radius: 8px;
	border: 1px solid #eee;
	background: #f5f5f5;
	cursor: pointer;
}

.card-audit-comment {
	margin-top: 10px;
	padding: 8px 10px;
	background: #fff7e6;
	border: 1px solid #ffe7ba;
	border-radius: 6px;
	font-size: 12px;
	color: #8a6d00;
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.audit-comment-text {
	font-size: 13px;
	color: #8a6d00;
	line-height: 1.5;
}

.pagination-row {
	display: flex;
	justify-content: center;
	align-items: center;
	gap: 14px;
	margin-top: 18px;
	font-size: 13px;
	color: #666;
}

.page-info {
	font-size: 12px;
	color: #999;
}

/* ======= Modal ======= */
.modal-mask {
	position: fixed;
	inset: 0;
	background: rgba(0, 0, 0, 0.45);
	z-index: 1000;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px;
	box-sizing: border-box;
}

.modal-box {
	background: #fff;
	border-radius: 12px;
	width: 100%;
	max-width: 900px;
	max-height: 90vh;
	display: flex;
	flex-direction: column;
	overflow: hidden;
	box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 14px 20px;
	border-bottom: 1px solid #f0f0f0;
	background: #f9fafc;
}

.modal-title {
	font-size: 16px;
	font-weight: 600;
	color: #222;
}

.modal-close {
	font-size: 26px;
	line-height: 1;
	color: #999;
	cursor: pointer;
	padding: 0 6px;
}

.modal-body {
	flex: 1;
	padding: 20px;
	overflow-y: auto;
	max-height: 60vh;
}

.detail-hero {
	display: flex;
	gap: 14px;
	margin-bottom: 20px;
	padding-bottom: 14px;
	border-bottom: 1px dashed #eee;
}

.detail-avatar {
	width: 120px;
	height: 120px;
	border-radius: 12px;
	border: 1px solid #eee;
	background: #f5f5f5;
	cursor: pointer;
	flex-shrink: 0;
	display: block;
	object-fit: cover;
}

.detail-hero-info {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.detail-name-row {
	display: flex;
	gap: 10px;
	align-items: center;
	margin-bottom: 4px;
}

.detail-name {
	font-size: 18px;
	font-weight: 700;
	color: #222;
}

.detail-meta {
	font-size: 13px;
	color: #555;
}

.link-btn {
	margin-left: 8px;
	color: #2979ff;
	font-size: 12px;
	border: 1px solid #2979ff;
	padding: 1px 8px;
	border-radius: 4px;
	cursor: pointer;
}

.link-btn.green {
	color: #19be6b;
	border-color: #19be6b;
}

.detail-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 12px 18px;
	margin-bottom: 18px;
}

.detail-item {
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.detail-item.full {
	grid-column: 1 / -1;
}

.detail-item-label {
	font-size: 11px;
	color: #999;
}

.detail-item-value {
	font-size: 13px;
	color: #333;
}

.detail-item-value.strong {
	font-weight: 700;
	font-size: 15px;
}

.detail-item-value.intro {
	line-height: 1.6;
	white-space: pre-wrap;
	color: #555;
}

.tags-wrap {
	display: flex;
	flex-wrap: wrap;
	gap: 5px;
	margin-top: 2px;
}

.tag-pill {
	padding: 2px 8px;
	font-size: 11px;
	background: #eef5ff;
	color: #2979ff;
	border-radius: 10px;
}

.detail-qualification {
	margin-bottom: 18px;
}

.detail-audit-history {
	background: #fff7e6;
	border: 1px solid #ffe7ba;
	padding: 10px 12px;
	border-radius: 6px;
}

.modal-footer {
	border-top: 1px solid #f0f0f0;
	padding: 14px 20px;
	display: flex;
	flex-direction: column;
	gap: 10px;
	background: #fafafa;
}

.audit-input {
	width: 100%;
	min-height: 60px;
	padding: 8px 10px;
	border: 1px solid #ddd;
	border-radius: 6px;
	font-size: 13px;
	box-sizing: border-box;
	background: #fff;
	resize: vertical;
}

.modal-btn-row {
	display: flex;
	gap: 10px;
	justify-content: flex-end;
}

@media (max-width: 1000px) {
	.card-body {
		grid-template-columns: repeat(2, 1fr);
	}

	.detail-grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

@media (max-width: 600px) {
	.card-body {
		grid-template-columns: 1fr;
	}

	.detail-grid {
		grid-template-columns: 1fr;
	}

	.card-head {
		flex-direction: column;
	}

	.teacher-brief {
		min-width: auto;
	}
}
</style>
