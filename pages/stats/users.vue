<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">用户明细统计</text>
				<text class="admin-page-sub">按日展示新增用户、家长/教师分项、活跃情况</text>
			</view>
			<view class="admin-page-actions">
				<button class="uni-button" size="mini" type="default" @click="load">{{ loading ? '加载中...' : '刷新' }}</button>
				<!-- #ifdef H5 -->
				<download-excel :fields="excelFields" :data="tableData" type="xls" :name="excelName">
					<button class="uni-button" size="mini" type="primary">导出 Excel</button>
				</download-excel>
				<!-- #endif -->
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

			<!-- 时间范围快捷键 -->
			<view class="admin-filter-bar">
				<text class="admin-filter-label">天数：</text>
				<text
					v-for="opt in daysOptions"
					:key="opt.value"
					class="admin-tab-pill"
					:class="{ active: days === opt.value }"
					@click="onDaysChange(opt.value)"
				>{{ opt.label }}</text>
				<text class="admin-text-muted" style="margin-left:auto;font-size:12px;">
					共 {{ summary.totalRows }} 天 · 新增 {{ summary.totalNew }} 人 · 活跃 {{ summary.totalActive }} 人次
				</text>
			</view>

			<!-- 汇总卡 -->
			<view class="admin-metric-row admin-metric-row-4">
				<view class="admin-metric admin-metric-primary">
					<text class="admin-metric-label">区间新增总数</text>
					<text class="admin-metric-value">{{ summary.totalNew }}</text>
				</view>
				<view class="admin-metric admin-metric-success">
					<text class="admin-metric-label">家长新增</text>
					<text class="admin-metric-value">{{ summary.totalParents }}</text>
				</view>
				<view class="admin-metric admin-metric-warning">
					<text class="admin-metric-label">教师新增</text>
					<text class="admin-metric-value">{{ summary.totalTeachers }}</text>
				</view>
				<view class="admin-metric admin-metric-info">
					<text class="admin-metric-label">区间活跃总人次</text>
					<text class="admin-metric-value">{{ summary.totalActive }}</text>
				</view>
			</view>

			<!-- 数据表 -->
			<view class="admin-card">
				<view class="admin-card-header">
					<text class="admin-card-title">每日明细（{{ days }} 天）</text>
				</view>
				<uni-table :loading="loading" border stripe emptyText="暂无数据">
					<uni-tr>
						<uni-th align="center" width="120">日期</uni-th>
						<uni-th align="center">新增总数</uni-th>
						<uni-th align="center">家长新增</uni-th>
						<uni-th align="center">教师新增</uni-th>
						<uni-th align="center">后台新增</uni-th>
						<uni-th align="center">活跃用户</uni-th>
						<uni-th align="center" width="120">家长占比</uni-th>
					</uni-tr>
					<uni-tr v-for="item in tableData" :key="item.date">
						<uni-td align="center">{{ item.date }}</uni-td>
						<uni-td align="center">
							<text class="admin-text-primary" style="font-weight:600;">{{ item.newUsers }}</text>
						</uni-td>
						<uni-td align="center"><text class="admin-text-success">{{ item.newParents }}</text></uni-td>
						<uni-td align="center"><text class="admin-text-warning">{{ item.newTeachers }}</text></uni-td>
						<uni-td align="center"><text class="admin-text-danger">{{ item.newAdmins }}</text></uni-td>
						<uni-td align="center">{{ item.activeUsers }}</uni-td>
						<uni-td align="center">
							<text class="admin-text-muted">{{ item.parentPercent }}</text>
						</uni-td>
					</uni-tr>
				</uni-table>
			</view>
		</view>

		<!-- #ifndef H5 -->
		<fix-window />
		<!-- #endif -->
	</view>
</template>

<script>
export default {
	data() {
		return {
			loading: false,
			errorMessage: '',
			days: 30,
			daysOptions: [
				{ label: '近 7 天', value: 7 },
				{ label: '近 30 天', value: 30 },
				{ label: '近 60 天', value: 60 },
				{ label: '近 90 天', value: 90 }
			],
			rawData: [],
			excelFields: {
				'日期': 'date',
				'新增总数': 'newUsers',
				'家长新增': 'newParents',
				'教师新增': 'newTeachers',
				'后台新增': 'newAdmins',
				'活跃用户': 'activeUsers',
				'家长占比': 'parentPercent'
			},
			excelName: 'user-daily-stats.xls'
		}
	},
	computed: {
		tableData() {
			if (!Array.isArray(this.rawData)) return []
			return [...this.rawData].reverse().map(item => {
				const total = item.newUsers || 0
				const parents = item.newParents || 0
				const percent = total ? Math.round((parents / total) * 100) + '%' : '0%'
				return {
					date: item.date,
					newUsers: item.newUsers || 0,
					newParents: item.newParents || 0,
					newTeachers: item.newTeachers || 0,
					newAdmins: item.newAdmins || 0,
					activeUsers: item.activeUsers || 0,
					parentPercent: percent
				}
			})
		},
		summary() {
			const data = this.rawData || []
			return {
				totalRows: data.length,
				totalNew: data.reduce((a, b) => a + (b.newUsers || 0), 0),
				totalParents: data.reduce((a, b) => a + (b.newParents || 0), 0),
				totalTeachers: data.reduce((a, b) => a + (b.newTeachers || 0), 0),
				totalActive: data.reduce((a, b) => a + (b.activeUsers || 0), 0)
			}
		}
	},
	onReady() {
		this.load()
	},
	methods: {
		onDaysChange(v) {
			this.days = v
			this.load()
		},
		async load() {
			this.loading = true
			this.errorMessage = ''
			try {
				const stats = uniCloud.importObject('houtai-stats', { customUI: true })
				const res = await stats.getDailyTrend({ days: this.days })
				if (res.code === 0 && Array.isArray(res.data)) {
					this.rawData = res.data
				} else {
					this.errorMessage = res.message || '加载数据失败'
					this.rawData = []
				}
			} catch (e) {
				if (e.errMsg && e.errMsg.indexOf('FUNCTION_NOT_FOUND') > -1) {
					this.errorMessage = 'houtai-stats 云对象尚未部署'
				} else {
					this.errorMessage = e.message || e.errMsg || '加载数据失败'
				}
				this.rawData = []
			} finally {
				this.loading = false
			}
		}
	}
}
</script>

<style>
.mb-m {
	margin-bottom: 16px;
}
</style>
