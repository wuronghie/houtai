<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">注册概览</text>
				<text class="admin-page-sub">用户注册量、角色分布、每日新增趋势</text>
			</view>
			<view class="admin-page-actions">
				<button class="uni-button" size="mini" type="default" @click="loadAll">{{ loading ? '加载中...' : '刷新' }}</button>
			</view>
		</view>

		<view class="admin-page">
			<uni-notice-bar
				v-if="errorMessage"
				showIcon
				class="mb-m"
				background-color="#fef0f0"
				color="#f56c6c"
				:text="errorMessage" />

			<!-- 日期区间筛选 -->
			<view class="admin-filter-bar">
				<text class="admin-filter-label">时间范围：</text>
				<text
					v-for="opt in rangeOptions"
					:key="opt.value"
					class="admin-tab-pill"
					:class="{ active: activeRange === opt.value }"
					@click="onRangeChange(opt.value)"
				>{{ opt.label }}</text>
				<view v-if="activeRange === 'custom'" class="custom-range">
					<uni-datetime-picker type="daterange" v-model="customRange" @change="onCustomChange" />
				</view>
				<text class="admin-text-muted" style="margin-left:auto;font-size:12px;">
					{{ rangeDisplay }}
				</text>
			</view>

			<!-- 核心指标 -->
			<view class="admin-metric-row">
				<view class="admin-metric admin-metric-primary">
					<text class="admin-metric-label">累计注册用户</text>
					<text class="admin-metric-value">{{ formatNumber(overview.totalUsers) }}</text>
					<text class="admin-metric-sub">不限时间（全库统计）</text>
				</view>
				<view class="admin-metric admin-metric-success">
					<text class="admin-metric-label">区间内新增</text>
					<text class="admin-metric-value">{{ formatNumber(overview.rangeNewUsers) }}</text>
					<text class="admin-metric-sub">{{ overview.days || 0 }} 天，日均 {{ formatNumber(overview.avgDailyNewUsers) }}</text>
				</view>
				<view class="admin-metric admin-metric-info">
					<text class="admin-metric-label">区间内家长新增</text>
					<text class="admin-metric-value admin-text-success">{{ formatNumber(overview.rangeParentUsers) }}</text>
					<text class="admin-metric-sub">占比 {{ percent(overview.rangeParentUsers, overview.rangeNewUsers) }}</text>
				</view>
				<view class="admin-metric admin-metric-warning">
					<text class="admin-metric-label">区间内教师新增</text>
					<text class="admin-metric-value admin-text-primary">{{ formatNumber(overview.rangeTeacherUsers) }}</text>
					<text class="admin-metric-sub">占比 {{ percent(overview.rangeTeacherUsers, overview.rangeNewUsers) }}</text>
				</view>
				<view class="admin-metric admin-metric-danger">
					<text class="admin-metric-label">区间内后台账号</text>
					<text class="admin-metric-value admin-text-danger">{{ formatNumber(overview.rangeAdminUsers) }}</text>
					<text class="admin-metric-sub">后台管理员新增</text>
				</view>
			</view>

			<view class="admin-metric-row admin-metric-row-gender">
				<view class="admin-metric admin-metric-primary">
					<text class="admin-metric-label">男教师（已审核）</text>
					<text class="admin-metric-value">{{ formatNumber(overview.teacherMaleCount) }}</text>
					<text class="admin-metric-sub">全库统计，与上方时间区间无关</text>
				</view>
				<view class="admin-metric admin-metric-success">
					<text class="admin-metric-label">女教师（已审核）</text>
					<text class="admin-metric-value admin-text-success">{{ formatNumber(overview.teacherFemaleCount) }}</text>
					<text class="admin-metric-sub">全库统计</text>
				</view>
				<view class="admin-metric admin-metric-info">
					<text class="admin-metric-label">招募·男孩（在招已审）</text>
					<text class="admin-metric-value">{{ formatNumber(overview.studentRecruitmentMaleCount) }}</text>
					<text class="admin-metric-sub">孩子性别为男，有效在招</text>
				</view>
				<view class="admin-metric admin-metric-warning">
					<text class="admin-metric-label">招募·女孩（在招已审）</text>
					<text class="admin-metric-value">{{ formatNumber(overview.studentRecruitmentFemaleCount) }}</text>
					<text class="admin-metric-sub">孩子性别为女，有效在招</text>
				</view>
			</view>

			<!-- 两个图表并排 -->
			<view class="chart-row">
				<view class="admin-card">
					<view class="admin-card-header">
						<view>
							<text class="admin-card-title">每日新增用户</text>
							<view class="admin-card-sub">柱状图按天展示新增情况</view>
						</view>
					</view>
					<view class="admin-chart-box">
						<view v-if="trendLoading" class="admin-empty">加载中...</view>
						<view v-else-if="!hasTrend" class="admin-empty">暂无数据</view>
						<qiun-data-charts v-else type="column" :chartData="dailyChartData" :opts="columnOpts" />
					</view>
				</view>
				<view class="admin-card">
					<view class="admin-card-header">
						<view>
							<text class="admin-card-title">全局角色分布</text>
							<view class="admin-card-sub">饼图展示家长 / 教师 / 后台比例</view>
						</view>
					</view>
					<view class="admin-chart-box">
						<view v-if="roleLoading" class="admin-empty">加载中...</view>
						<view v-else-if="!roleChartData.series || !roleChartData.series[0].data.length" class="admin-empty">暂无数据</view>
						<qiun-data-charts v-else type="ring" :chartData="roleChartData" :opts="ringOpts" />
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
const DAY_MS = 24 * 60 * 60 * 1000

function startOfToday() {
	const d = new Date()
	d.setHours(0, 0, 0, 0)
	return d.getTime()
}

function formatDate(ts) {
	const d = new Date(ts)
	const pad = (n) => String(n).padStart(2, '0')
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default {
	data() {
		return {
			loading: false,
			trendLoading: false,
			roleLoading: false,
			errorMessage: '',
			activeRange: '30d',
			customRange: [],
			rangeOptions: [
				{ label: '今日', value: 'today' },
				{ label: '近 7 天', value: '7d' },
				{ label: '近 30 天', value: '30d' },
				{ label: '近 90 天', value: '90d' },
				{ label: '自定义', value: 'custom' }
			],
			overview: {
				totalUsers: 0,
				rangeNewUsers: 0,
				rangeParentUsers: 0,
				rangeTeacherUsers: 0,
				rangeAdminUsers: 0,
				avgDailyNewUsers: 0,
				days: 0,
				startTime: 0,
				endTime: 0,
				teacherMaleCount: 0,
				teacherFemaleCount: 0,
				studentRecruitmentMaleCount: 0,
				studentRecruitmentFemaleCount: 0
			},
			trend: [],
			roleBreakdown: { parent: 0, teacher: 0, admin: 0 },
			columnOpts: {
				color: ['#2979ff', '#19be6b', '#ff9500'],
				padding: [15, 15, 0, 15],
				enableScroll: false,
				legend: { show: true, position: 'top', fontSize: 12 },
				xAxis: { disableGrid: true, rotateLabel: true, labelCount: 8, itemCount: 12 },
				yAxis: { gridType: 'dash', dashLength: 2, splitNumber: 4, min: 0 },
				extra: { column: { type: 'group', width: 14, activeBgColor: '#000000', activeBgOpacity: 0.08 } }
			},
			ringOpts: {
				color: ['#19be6b', '#2979ff', '#dd524d'],
				padding: [15, 15, 0, 15],
				enableScroll: false,
				legend: { show: true, position: 'right', fontSize: 12 },
				title: { name: '', color: '#666', fontSize: 14 },
				subtitle: { name: '', color: '#999', fontSize: 12 },
				extra: { ring: { ringWidth: 40, centerColor: '#fff' } }
			}
		}
	},
	computed: {
		rangeDisplay() {
			const s = this.overview.startTime
			const e = this.overview.endTime
			if (!s || !e) return ''
			return `${formatDate(s)} ~ ${formatDate(e - 1)}`
		},
		hasTrend() {
			return Array.isArray(this.trend) && this.trend.length > 0
		},
		dailyChartData() {
			if (!this.hasTrend) return {}
			return {
				categories: this.trend.map(d => this.shortDate(d.date)),
				series: [
					{ name: '家长', data: this.trend.map(d => d.newParents || 0) },
					{ name: '教师', data: this.trend.map(d => d.newTeachers || 0) },
					{ name: '后台', data: this.trend.map(d => d.newAdmins || 0) }
				]
			}
		},
		roleChartData() {
			const r = this.roleBreakdown || {}
			return {
				series: [
					{
						data: [
							{ name: '家长', value: r.parent || 0 },
							{ name: '教师', value: r.teacher || 0 },
							{ name: '后台账号', value: r.admin || 0 }
						]
					}
				]
			}
		}
	},
	onReady() {
		this.loadAll()
	},
	methods: {
		getStatsObject() {
			return uniCloud.importObject('houtai-stats', { customUI: true })
		},
		onRangeChange(v) {
			this.activeRange = v
			if (v === 'custom') {
				return
			}
			this.loadOverview()
			this.loadTrend()
		},
		onCustomChange() {
			if (Array.isArray(this.customRange) && this.customRange.length === 2) {
				this.loadOverview()
				this.loadTrend()
			}
		},
		getRange() {
			const now = startOfToday() + DAY_MS
			if (this.activeRange === 'today') {
				return { startTime: startOfToday(), endTime: now, days: 1 }
			}
			if (this.activeRange === '7d') return { startTime: now - 7 * DAY_MS, endTime: now, days: 7 }
			if (this.activeRange === '30d') return { startTime: now - 30 * DAY_MS, endTime: now, days: 30 }
			if (this.activeRange === '90d') return { startTime: now - 90 * DAY_MS, endTime: now, days: 90 }
			if (this.activeRange === 'custom' && Array.isArray(this.customRange) && this.customRange.length === 2) {
				const s = new Date(this.customRange[0]).setHours(0, 0, 0, 0)
				const e = new Date(this.customRange[1]).setHours(0, 0, 0, 0) + DAY_MS
				return { startTime: s, endTime: e, days: Math.max(1, Math.round((e - s) / DAY_MS)) }
			}
			return { startTime: now - 30 * DAY_MS, endTime: now, days: 30 }
		},
		loadAll() {
			this.loadOverview()
			this.loadTrend()
			this.loadRoleBreakdown()
		},
		async loadOverview() {
			this.loading = true
			this.errorMessage = ''
			try {
				const stats = this.getStatsObject()
				const { startTime, endTime } = this.getRange()
				const res = await stats.getRegisterOverview({ startTime, endTime })
				if (res.code === 0 && res.data) {
					this.overview = res.data
				} else {
					this.errorMessage = res.message || '加载概览失败'
				}
			} catch (e) {
				this.errorMessage = this.resolveErrorMessage(e, '加载概览失败')
			} finally {
				this.loading = false
			}
		},
		async loadTrend() {
			this.trendLoading = true
			try {
				const stats = this.getStatsObject()
				const { days } = this.getRange()
				const res = await stats.getDailyTrend({ days })
				if (res.code === 0 && Array.isArray(res.data)) {
					this.trend = res.data
				} else {
					this.trend = []
				}
			} catch (e) {
				this.trend = []
			} finally {
				this.trendLoading = false
			}
		},
		async loadRoleBreakdown() {
			this.roleLoading = true
			try {
				const stats = this.getStatsObject()
				const res = await stats.getRoleBreakdown()
				if (res.code === 0 && res.data) {
					this.roleBreakdown = res.data
				}
			} catch (e) {
				// ignore
			} finally {
				this.roleLoading = false
			}
		},
		resolveErrorMessage(err, fallback) {
			if (!err) return fallback
			if (err.errMsg && err.errMsg.indexOf('FUNCTION_NOT_FOUND') > -1) {
				return 'houtai-stats 云对象尚未部署，请先在 HBuilderX 中上传部署'
			}
			return err.message || err.errMsg || fallback
		},
		formatNumber(n) {
			if (n === null || n === undefined || isNaN(Number(n))) return '0'
			return String(Number(n))
		},
		percent(a, b) {
			if (!b) return '0%'
			return Math.round((Number(a || 0) / Number(b || 0)) * 100) + '%'
		},
		shortDate(str) {
			if (!str) return ''
			const parts = String(str).split('-')
			if (parts.length === 3) return parts[1] + '/' + parts[2]
			return str
		}
	}
}
</script>

<style>
.mb-m {
	margin-bottom: 16px;
}

.admin-metric-row-gender {
	margin-top: -4px;
	margin-bottom: 20px;
}

.chart-row {
	display: grid;
	grid-template-columns: 2fr 1fr;
	gap: 16px;
}

.custom-range {
	margin-left: 8px;
	display: inline-flex;
	align-items: center;
}

@media (max-width: 1000px) {
	.chart-row {
		grid-template-columns: 1fr;
	}
}
</style>
