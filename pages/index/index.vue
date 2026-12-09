<template>
	<view class="fix-top-window">
		<view class="uni-header dashboard-header">
			<view class="dashboard-title">
				<text class="dashboard-title-main">后台数据总览</text>
				<text class="dashboard-title-sub">{{ todayLabel }} · 核心业务指标与待办任务</text>
			</view>
			<view class="dashboard-actions">
				<button class="uni-button dashboard-refresh" size="mini" type="default" @click="refreshAll">
					<text>{{ loading ? '加载中...' : '刷新' }}</text>
				</button>
			</view>
		</view>

		<view class="uni-container dashboard-container">
			<uni-notice-bar
				v-if="errorMessage"
				showIcon
				class="dashboard-error"
				background-color="#fef0f0"
				color="#f56c6c"
				:text="errorMessage" />

			<view
				v-if="hasPayoutAlert"
				class="payout-alert"
				@click="gotoPayoutAlert"
			>
				<view class="payout-alert-main">
					<text class="payout-alert-title">打款失败待处理</text>
					<text class="payout-alert-text">{{ payoutAlertText }}</text>
				</view>
				<text class="payout-alert-link">立即处理 ></text>
			</view>

			<!-- 核心指标卡片 -->
			<view class="metric-grid">
				<view class="metric-card metric-card-primary">
					<view class="metric-card-label">累计注册用户</view>
					<view class="metric-card-value">{{ formatNumber(metrics.totalUsers) }}</view>
					<view class="metric-card-foot">覆盖家长、教师、后台账号</view>
				</view>
				<view class="metric-card metric-card-success">
					<view class="metric-card-label">今日新增用户</view>
					<view class="metric-card-value">{{ formatNumber(metrics.todayNewUsers) }}</view>
					<view class="metric-card-foot">按 register_date 当日统计</view>
				</view>
				<view class="metric-card metric-card-info">
					<view class="metric-card-label">今日活跃用户</view>
					<view class="metric-card-value">{{ formatNumber(metrics.todayActiveUsers) }}</view>
					<view class="metric-card-foot">今日有登录记录的用户数</view>
				</view>
				<view class="metric-card metric-card-warning">
					<view class="metric-card-label">待审核教师</view>
					<view class="metric-card-value">{{ formatNumber(metrics.pendingTeacherCount) }}</view>
					<view class="metric-card-foot">
						<text class="metric-card-link" @click="goto('/pages/audit/teachers')">立即处理 ></text>
					</view>
				</view>
			</view>

			<view class="metric-grid metric-grid-sm">
				<view class="metric-mini">
					<view class="metric-mini-label">待审核招募</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.pendingRecruitmentCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">今日订单数</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.todayOrderCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">今日成交金额</view>
					<view class="metric-mini-value">¥{{ formatAmount(metrics.todayOrderAmount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">在线教师</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.onlineTeacherCount) }}</view>
				</view>
			</view>

			<view class="metric-grid metric-grid-sm metric-gender">
				<view class="metric-mini">
					<view class="metric-mini-label">男教师（已审核）</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.teacherMaleCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">女教师（已审核）</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.teacherFemaleCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">招募·男孩（在招已审）</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.studentRecruitmentMaleCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">招募·女孩（在招已审）</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.studentRecruitmentFemaleCount) }}</view>
				</view>
			</view>

			<!-- 课堂打卡 KPI -->
			<view class="metric-grid metric-grid-sm metric-clock">
				<view class="metric-mini" @click="goto('/pages/appointments/list?clockFilter=not_started')">
					<view class="metric-mini-label">待上课打卡</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.needClockInCount) }}</view>
				</view>
				<view class="metric-mini" @click="goto('/pages/appointments/list?clockFilter=started_not_ended')">
					<view class="metric-mini-label">待下课打卡</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.needClockOutCount) }}</view>
				</view>
				<view class="metric-mini metric-mini-warning" @click="goto('/pages/appointments/list?clockFilter=started_not_ended')">
					<view class="metric-mini-label">超时未下课打卡</view>
					<view class="metric-mini-value">{{ formatNumber(metrics.overdueClockOutCount) }}</view>
				</view>
			</view>

			<view class="metric-grid metric-grid-sm metric-finance">
				<view
					class="metric-mini"
					:class="{ 'metric-mini-warning': payoutFailCount > 0 }"
					@click="goto('/pages/payout-failures/list')"
				>
					<view class="metric-mini-label">打款失败</view>
					<view class="metric-mini-value">{{ formatNumber(payoutFailCount) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">累计流水</view>
					<view class="metric-mini-value">¥{{ formatAmount(metrics.cumulativeFlow) }}</view>
				</view>
				<view class="metric-mini">
					<view class="metric-mini-label">累计平台收入</view>
					<view class="metric-mini-value">¥{{ formatAmount(metrics.cumulativePlatformIncome) }}</view>
				</view>
			</view>

			<!-- 趋势图区 -->
			<view class="chart-grid">
				<view class="chart-card">
					<view class="chart-card-header">
						<text class="chart-card-title">近 30 天新增用户</text>
						<text class="chart-card-sub">按日统计，区分家长/教师</text>
					</view>
					<view class="chart-card-body">
						<view v-if="trendLoading" class="chart-placeholder">加载中...</view>
						<view v-else-if="!hasTrendData" class="chart-placeholder">暂无数据</view>
						<qiun-data-charts v-else type="line" :chartData="newUserChartData" :opts="chartOpts" />
					</view>
				</view>
				<view class="chart-card">
					<view class="chart-card-header">
						<text class="chart-card-title">近 30 天活跃用户</text>
						<text class="chart-card-sub">基于 last_login_date 统计</text>
					</view>
					<view class="chart-card-body">
						<view v-if="trendLoading" class="chart-placeholder">加载中...</view>
						<view v-else-if="!hasTrendData" class="chart-placeholder">暂无数据</view>
						<qiun-data-charts v-else type="area" :chartData="activeUserChartData" :opts="chartOpts" />
					</view>
				</view>
			</view>

			<!-- 快捷入口 -->
			<view class="shortcut-section">
				<view class="section-title">快捷入口</view>
				<view class="shortcut-grid">
					<view class="shortcut-item" @click="goto('/pages/audit/teachers')">
						<view class="shortcut-icon shortcut-icon-warning">教</view>
						<text class="shortcut-text">教师审核</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/refunds/list')">
						<view class="shortcut-icon shortcut-icon-warning">退</view>
						<text class="shortcut-text">退款审核</text>
					</view>
					<view class="shortcut-item" @click="gotoPayoutAlert">
						<view class="shortcut-icon shortcut-icon-warning">款</view>
						<text class="shortcut-text">打款失败</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/recruitment/list')">
						<view class="shortcut-icon shortcut-icon-info">招</view>
						<text class="shortcut-text">招募审核</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/system/user/list')">
						<view class="shortcut-icon shortcut-icon-primary">用</view>
						<text class="shortcut-text">用户管理</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/payment-orders/list')">
						<view class="shortcut-icon shortcut-icon-success">订</view>
						<text class="shortcut-text">订单管理</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/stats/overview')">
						<view class="shortcut-icon shortcut-icon-stat">统</view>
						<text class="shortcut-text">数据统计</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/teacher-profiles/list')">
						<view class="shortcut-icon shortcut-icon-default">档</view>
						<text class="shortcut-text">教师档案</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/appointments/list')">
						<view class="shortcut-icon shortcut-icon-default">约</view>
						<text class="shortcut-text">预约列表</text>
					</view>
					<view class="shortcut-item" @click="goto('/pages/coupons/list')">
						<view class="shortcut-icon shortcut-icon-default">券</view>
						<text class="shortcut-text">优惠券</text>
					</view>
				</view>
			</view>

			<!-- 待办清单 -->
			<view class="pending-grid">
				<view class="pending-card">
					<view class="pending-header">
						<text class="section-title">待审核教师（最新 5 条）</text>
						<text class="pending-more" @click="goto('/pages/audit/teachers')">查看全部 ></text>
					</view>
					<view v-if="pendingLoading" class="pending-empty">加载中...</view>
					<view v-else-if="!pendingTeachers.length" class="pending-empty">暂无待审核教师</view>
					<view v-else class="pending-list">
						<view
							v-for="item in pendingTeachers"
							:key="item._id"
							class="pending-item"
							@click="gotoTeacherAudit(item)"
						>
							<view class="pending-avatar">
								<image v-if="item.avatar" :src="displayImageUrl(item.avatar)" mode="aspectFill" class="pending-avatar-img" />
								<text v-else class="pending-avatar-text">{{ getInitial(item.display_name) }}</text>
							</view>
							<view class="pending-info">
								<view class="pending-name">{{ item.display_name || '未填写姓名' }}</view>
								<view class="pending-sub">{{ getSubjectsText(item) }}</view>
							</view>
							<view class="pending-time">{{ formatRelativeTime(item.create_date) }}</view>
						</view>
					</view>
				</view>

				<view class="pending-card">
					<view class="pending-header">
						<text class="section-title">待审核招募（最新 5 条）</text>
						<text class="pending-more" @click="goto('/pages/recruitment/list')">查看全部 ></text>
					</view>
					<view v-if="pendingLoading" class="pending-empty">加载中...</view>
					<view v-else-if="!pendingRecruitments.length" class="pending-empty">暂无待审核招募</view>
					<view v-else class="pending-list">
						<view
							v-for="item in pendingRecruitments"
							:key="item._id"
							class="pending-item"
							@click="gotoRecruitmentDetail(item)"
						>
							<view class="pending-avatar pending-avatar-info">
								<text class="pending-avatar-text">家</text>
							</view>
							<view class="pending-info">
								<view class="pending-name">{{ item.parent_label || (item.student_name ? item.student_name + '家长' : '家长') }}</view>
								<view class="pending-sub">{{ getRecruitmentSub(item) }}</view>
							</view>
							<view class="pending-time">{{ formatRelativeTime(item.create_time) }}</view>
						</view>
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
import { displayImageUrl } from '../../js_sdk/utils/cloudFile.js'
const EMPTY_METRICS = {
	totalUsers: 0,
	todayNewUsers: 0,
	todayActiveUsers: 0,
	pendingTeacherCount: 0,
	pendingRecruitmentCount: 0,
	todayOrderCount: 0,
	todayOrderAmount: 0,
	onlineTeacherCount: 0,
	teacherMaleCount: 0,
	teacherFemaleCount: 0,
	studentRecruitmentMaleCount: 0,
	studentRecruitmentFemaleCount: 0,
	needClockInCount: 0,
	needClockOutCount: 0,
	overdueClockOutCount: 0,
	cumulativeFlow: 0,
	cumulativePlatformIncome: 0,
	payoutFailCount: 0,
	teacherPayPendingCount: 0,
	merchantFundFailCount: 0
}

const CHART_COLORS = ['#2979ff', '#19be6b', '#ff9500', '#dd524d']

export default {
	data() {
		return {
			loading: false,
			trendLoading: false,
			pendingLoading: false,
			errorMessage: '',
			metrics: { ...EMPTY_METRICS },
			trend: [],
			pendingTeachers: [],
			pendingRecruitments: [],
			chartOpts: {
				color: CHART_COLORS,
				padding: [15, 10, 0, 15],
				enableScroll: false,
				legend: {
					show: true,
					position: 'top',
					float: 'right',
					fontSize: 12
				},
				xAxis: {
					disableGrid: true,
					rotateLabel: true,
					labelCount: 6,
					itemCount: 12
				},
				yAxis: {
					gridType: 'dash',
					dashLength: 2,
					splitNumber: 4,
					min: 0
				},
				extra: {
					line: {
						type: 'curve',
						width: 2,
						activeType: 'hollow'
					},
					area: {
						type: 'curve',
						opacity: 0.2,
						addLine: true,
						width: 2,
						gradient: true
					}
				}
			}
		}
	},
	computed: {
		todayLabel() {
			const d = new Date()
			const pad = (n) => String(n).padStart(2, '0')
			const weekdays = ['日', '一', '二', '三', '四', '五', '六']
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 星期${weekdays[d.getDay()]}`
		},
		hasTrendData() {
			return Array.isArray(this.trend) && this.trend.length > 0
		},
		payoutFailCount() {
			return Number(this.metrics.payoutFailCount || this.metrics.merchantFundFailCount || 0)
		},
		teacherPayPendingCount() {
			return Number(this.metrics.teacherPayPendingCount || 0)
		},
		hasPayoutAlert() {
			return this.payoutFailCount > 0 || this.teacherPayPendingCount > 0
		},
		payoutAlertText() {
			const parts = []
			if (this.payoutFailCount > 0) parts.push(`${this.payoutFailCount} 笔教师打款失败`)
			if (this.teacherPayPendingCount > 0) parts.push(`${this.teacherPayPendingCount} 笔退款课酬待补打`)
			return parts.length ? `${parts.join('，')}，请及时处理` : ''
		},
		newUserChartData() {
			if (!this.hasTrendData) return {}
			return {
				categories: this.trend.map(d => this.shortDate(d.date)),
				series: [
					{ name: '家长新增', data: this.trend.map(d => d.newParents || 0) },
					{ name: '教师新增', data: this.trend.map(d => d.newTeachers || 0) },
					{ name: '总新增', data: this.trend.map(d => d.newUsers || 0) }
				]
			}
		},
		activeUserChartData() {
			if (!this.hasTrendData) return {}
			return {
				categories: this.trend.map(d => this.shortDate(d.date)),
				series: [
					{ name: '活跃用户', data: this.trend.map(d => d.activeUsers || 0) }
				]
			}
		}
	},
	onReady() {
		this.refreshAll()
	},
	methods: {
		displayImageUrl,
		refreshAll() {
			this.loadMetrics()
			this.loadTrend()
			this.loadPending()
		},
		getStatsObject() {
			return uniCloud.importObject('houtai-stats', { customUI: true })
		},
		async loadMetrics() {
			this.loading = true
			this.errorMessage = ''
			try {
				const stats = this.getStatsObject()
				const res = await stats.getDashboardMetrics()
				if (res.code === 0 && res.data) {
					this.metrics = { ...EMPTY_METRICS, ...res.data }
				} else {
					this.errorMessage = res.message || '加载仪表盘数据失败'
				}
			} catch (e) {
				this.errorMessage = this.resolveErrorMessage(e, '加载仪表盘数据失败，请检查 houtai-stats 云对象是否已部署')
			} finally {
				this.loading = false
			}
		},
		async loadTrend() {
			this.trendLoading = true
			try {
				const stats = this.getStatsObject()
				const res = await stats.getDailyTrend({ days: 30 })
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
		async loadPending() {
			this.pendingLoading = true
			try {
				const stats = this.getStatsObject()
				const res = await stats.getPendingTasks({ limit: 5 })
				if (res.code === 0 && res.data) {
					this.pendingTeachers = res.data.pendingTeachers || []
					this.pendingRecruitments = res.data.pendingRecruitments || []
				} else {
					this.pendingTeachers = []
					this.pendingRecruitments = []
				}
			} catch (e) {
				this.pendingTeachers = []
				this.pendingRecruitments = []
			} finally {
				this.pendingLoading = false
			}
		},
		resolveErrorMessage(err, fallback) {
			if (!err) return fallback
			if (err.errMsg && err.errMsg.indexOf('FUNCTION_NOT_FOUND') > -1) {
				return 'houtai-stats 云对象尚未部署，请先在 HBuilderX 中上传部署'
			}
			return err.message || err.errMsg || fallback
		},
		goto(url) {
			uni.navigateTo({
				url,
				fail: (err) => {
					uni.showToast({
						title: '页面暂未实现：' + (err && err.errMsg ? err.errMsg : url),
						icon: 'none'
					})
				}
			})
		},
		gotoPayoutAlert() {
			if (this.payoutFailCount > 0) {
				this.goto('/pages/payout-failures/list')
				return
			}
			this.goto('/pages/refunds/list?status=teacher_pay_pending')
		},
		gotoTeacherAudit() {
			this.goto('/pages/audit/teachers')
		},
		gotoRecruitmentDetail(item) {
			if (!item || !item._id) return
			uni.navigateTo({ url: '/pages/recruitment/detail?id=' + item._id })
		},
		formatNumber(n) {
			if (n === null || n === undefined || isNaN(Number(n))) return '0'
			const num = Number(n)
			if (num < 10000) return String(num)
			return (num / 10000).toFixed(1) + 'w'
		},
		formatAmount(n) {
			if (n === null || n === undefined || isNaN(Number(n))) return '0.00'
			return Number(n).toFixed(2)
		},
		shortDate(str) {
			if (!str) return ''
			const parts = String(str).split('-')
			if (parts.length === 3) {
				return parts[1] + '/' + parts[2]
			}
			return str
		},
		getInitial(name) {
			const n = String(name || '').trim()
			return n ? n.charAt(0) : '师'
		},
		getSubjectsText(item) {
			const subjects = Array.isArray(item.subjects) ? item.subjects : []
			const grades = Array.isArray(item.grades) ? item.grades : []
			const parts = []
			if (subjects.length) parts.push(subjects.slice(0, 2).join('、'))
			if (grades.length) parts.push(grades.slice(0, 2).join('、'))
			return parts.length ? parts.join(' / ') : '未填写科目'
		},
		getRecruitmentSub(item) {
			const parts = []
			if (item.subject) parts.push('科目：' + item.subject)
			if (item.student_grade) parts.push('年级：' + item.student_grade)
			const min = Number(item.budget_min)
			const max = Number(item.budget_max)
			if (Number.isFinite(min) && min > 0 && Number.isFinite(max) && max > 0) {
				parts.push(`${min}-${max}元/小时`)
			} else if (Number.isFinite(min) && min > 0) {
				parts.push(`${min}元/小时起`)
			}
			return parts.length ? parts.join(' / ') : '暂无详情'
		},
		formatRelativeTime(ts) {
			if (!ts) return '-'
			const now = Date.now()
			const time = typeof ts === 'number' ? ts : new Date(ts).getTime()
			if (!time) return '-'
			const diff = now - time
			if (diff < 60 * 1000) return '刚刚'
			if (diff < 60 * 60 * 1000) return Math.floor(diff / (60 * 1000)) + ' 分钟前'
			if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / (60 * 60 * 1000)) + ' 小时前'
			if (diff < 7 * 24 * 60 * 60 * 1000) return Math.floor(diff / (24 * 60 * 60 * 1000)) + ' 天前'
			const d = new Date(time)
			const pad = (n) => String(n).padStart(2, '0')
			return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
		}
	}
}
</script>

<style>
.dashboard-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 16px 20px;
	background: #fff;
	border-bottom: 1px solid #f0f0f0;
}

.dashboard-title {
	display: flex;
	flex-direction: column;
}

.dashboard-title-main {
	font-size: 18px;
	font-weight: 600;
	color: #222;
	line-height: 1.4;
}

.dashboard-title-sub {
	margin-top: 4px;
	font-size: 12px;
	color: #999;
}

.dashboard-actions {
	display: flex;
	gap: 8px;
}

.dashboard-refresh {
	min-width: 70px;
}

.dashboard-container {
	padding: 16px 20px 40px;
}

.dashboard-error {
	margin-bottom: 16px;
}

.payout-alert {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 16px;
	padding: 14px 16px;
	background: #fef0f0;
	border: 1px solid #fbc4c4;
	border-radius: 8px;
	cursor: pointer;
}

.payout-alert-main {
	display: flex;
	flex-direction: column;
	gap: 4px;
	min-width: 0;
}

.payout-alert-title {
	font-size: 14px;
	font-weight: 600;
	color: #c45656;
}

.payout-alert-text {
	font-size: 13px;
	line-height: 1.5;
	color: #f56c6c;
}

.payout-alert-link {
	flex-shrink: 0;
	font-size: 13px;
	color: #f56c6c;
	font-weight: 600;
}

.metric-grid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 16px;
	margin-bottom: 16px;
}

.metric-grid-sm {
	grid-template-columns: repeat(4, 1fr);
	gap: 12px;
	margin-bottom: 20px;
}

.metric-card {
	padding: 18px 20px;
	border-radius: 10px;
	background: #fff;
	border: 1px solid #f0f0f0;
	box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
	position: relative;
	overflow: hidden;
}

.metric-card::before {
	content: '';
	position: absolute;
	top: 0;
	left: 0;
	width: 4px;
	height: 100%;
	background: #2979ff;
}

.metric-card-primary::before { background: #2979ff; }
.metric-card-success::before { background: #19be6b; }
.metric-card-info::before { background: #1fc6e5; }
.metric-card-warning::before { background: #ff9500; }

.metric-card-label {
	font-size: 13px;
	color: #999;
	margin-bottom: 10px;
}

.metric-card-value {
	font-size: 28px;
	font-weight: 700;
	color: #222;
	line-height: 1.2;
	margin-bottom: 8px;
	font-family: "DIN", "Helvetica Neue", Arial, sans-serif;
}

.metric-card-foot {
	font-size: 12px;
	color: #999;
}

.metric-card-link {
	color: #2979ff;
	cursor: pointer;
	font-weight: 500;
}

.metric-mini {
	padding: 14px 16px;
	border-radius: 8px;
	background: #fff;
	border: 1px solid #f0f0f0;
}

.metric-mini-label {
	font-size: 12px;
	color: #999;
	margin-bottom: 6px;
}

.metric-mini-value {
	font-size: 20px;
	font-weight: 600;
	color: #222;
	line-height: 1.2;
}

.metric-mini-warning {
	background: #fff7ed;
	border-color: #fdba74;
}

.metric-mini-warning .metric-mini-label {
	color: #9a3412;
}

.metric-mini-warning .metric-mini-value {
	color: #c2410c;
}

.metric-clock {
	margin-top: 12px;
}

.chart-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16px;
	margin-bottom: 20px;
}

.chart-card {
	background: #fff;
	border-radius: 10px;
	border: 1px solid #f0f0f0;
	padding: 16px;
	display: flex;
	flex-direction: column;
}

.chart-card-header {
	display: flex;
	flex-direction: column;
	margin-bottom: 10px;
}

.chart-card-title {
	font-size: 15px;
	font-weight: 600;
	color: #333;
	line-height: 1.4;
}

.chart-card-sub {
	font-size: 12px;
	color: #999;
	margin-top: 2px;
}

.chart-card-body {
	flex: 1;
	min-height: 240px;
	position: relative;
}

.chart-placeholder {
	height: 240px;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #bbb;
	font-size: 13px;
}

.shortcut-section {
	background: #fff;
	border-radius: 10px;
	border: 1px solid #f0f0f0;
	padding: 16px 16px 4px;
	margin-bottom: 20px;
}

.section-title {
	font-size: 15px;
	font-weight: 600;
	color: #333;
	display: block;
	margin-bottom: 14px;
}

.shortcut-grid {
	display: grid;
	grid-template-columns: repeat(8, 1fr);
	gap: 12px;
}

.shortcut-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 10px 6px;
	border-radius: 8px;
	cursor: pointer;
	transition: background 0.2s;
}

.shortcut-item:hover {
	background: #f5f7fa;
}

.shortcut-icon {
	width: 44px;
	height: 44px;
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #fff;
	font-size: 18px;
	font-weight: 600;
	margin-bottom: 6px;
}

.shortcut-icon-primary { background: linear-gradient(135deg, #2979ff, #4098ff); }
.shortcut-icon-success { background: linear-gradient(135deg, #19be6b, #3ad986); }
.shortcut-icon-warning { background: linear-gradient(135deg, #ff9500, #ffb347); }
.shortcut-icon-info { background: linear-gradient(135deg, #1fc6e5, #66d9ec); }
.shortcut-icon-stat { background: linear-gradient(135deg, #722ed1, #9254de); }
.shortcut-icon-default { background: linear-gradient(135deg, #8c9aaf, #a9b5c6); }

.shortcut-text {
	font-size: 12px;
	color: #666;
	text-align: center;
}

.pending-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16px;
}

.pending-card {
	background: #fff;
	border-radius: 10px;
	border: 1px solid #f0f0f0;
	padding: 16px;
}

.pending-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 12px;
}

.pending-header .section-title {
	margin-bottom: 0;
}

.pending-more {
	font-size: 12px;
	color: #2979ff;
	cursor: pointer;
}

.pending-empty {
	padding: 40px 0;
	text-align: center;
	color: #bbb;
	font-size: 13px;
}

.pending-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.pending-item {
	display: flex;
	align-items: center;
	padding: 10px 12px;
	border-radius: 8px;
	background: #fafbfc;
	cursor: pointer;
	transition: background 0.2s;
}

.pending-item:hover {
	background: #f0f4fa;
}

.pending-avatar {
	width: 40px;
	height: 40px;
	border-radius: 50%;
	background: linear-gradient(135deg, #ff9500, #ffb347);
	display: flex;
	align-items: center;
	justify-content: center;
	margin-right: 12px;
	overflow: hidden;
	flex-shrink: 0;
}

.pending-avatar-info {
	background: linear-gradient(135deg, #1fc6e5, #66d9ec);
}

.pending-avatar-img {
	width: 100%;
	height: 100%;
}

.pending-avatar-text {
	color: #fff;
	font-size: 15px;
	font-weight: 600;
}

.pending-info {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
}

.pending-name {
	font-size: 14px;
	color: #333;
	font-weight: 500;
	line-height: 1.4;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.pending-sub {
	margin-top: 3px;
	font-size: 12px;
	color: #999;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.pending-time {
	font-size: 12px;
	color: #bbb;
	margin-left: 10px;
	flex-shrink: 0;
}

/* 窄屏自适应 */
@media (max-width: 1200px) {
	.metric-grid,
	.metric-grid-sm {
		grid-template-columns: repeat(2, 1fr);
	}
	.chart-grid,
	.pending-grid {
		grid-template-columns: 1fr;
	}
	.shortcut-grid {
		grid-template-columns: repeat(4, 1fr);
	}
}

@media (max-width: 600px) {
	.dashboard-container {
		padding: 12px;
	}
	.metric-grid,
	.metric-grid-sm {
		grid-template-columns: 1fr;
	}
}
</style>
