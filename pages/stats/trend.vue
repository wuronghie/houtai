<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">趋势分析</text>
				<text class="admin-page-sub">按维度切换查看新增、活跃、累计增长曲线</text>
			</view>
			<view class="admin-page-actions">
				<button class="uni-button" size="mini" type="default" @click="load">{{ loading ? '加载中...' : '刷新' }}</button>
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

			<view class="admin-filter-bar">
				<text class="admin-filter-label">维度：</text>
				<text
					v-for="opt in dimensionOptions"
					:key="opt.value"
					class="admin-tab-pill"
					:class="{ active: dimension === opt.value }"
					@click="dimension = opt.value"
				>{{ opt.label }}</text>
				<text class="admin-filter-label" style="margin-left:20px;">时间跨度：</text>
				<text
					v-for="opt in daysOptions"
					:key="opt.value"
					class="admin-tab-pill"
					:class="{ active: days === opt.value }"
					@click="onDaysChange(opt.value)"
				>{{ opt.label }}</text>
			</view>

			<!-- 指标卡 -->
			<view class="admin-metric-row admin-metric-row-3">
				<view class="admin-metric admin-metric-primary">
					<text class="admin-metric-label">区间累计</text>
					<text class="admin-metric-value">{{ metrics.total }}</text>
					<text class="admin-metric-sub">{{ days }} 天合计</text>
				</view>
				<view class="admin-metric admin-metric-success">
					<text class="admin-metric-label">区间日均</text>
					<text class="admin-metric-value">{{ metrics.avg }}</text>
					<text class="admin-metric-sub">平均每日</text>
				</view>
				<view class="admin-metric admin-metric-warning">
					<text class="admin-metric-label">峰值</text>
					<text class="admin-metric-value">{{ metrics.peak }}</text>
					<text class="admin-metric-sub">{{ metrics.peakDate || '-' }}</text>
				</view>
			</view>

			<!-- 主图 -->
			<view class="admin-card">
				<view class="admin-card-header">
					<view>
						<text class="admin-card-title">{{ activeDimension.label }}趋势</text>
						<view class="admin-card-sub">{{ activeDimension.desc }}</view>
					</view>
				</view>
				<view class="admin-chart-box" style="min-height: 400px;">
					<view v-if="loading" class="admin-empty">加载中...</view>
					<view v-else-if="!hasData" class="admin-empty">暂无数据</view>
					<qiun-data-charts
						v-else
						:key="dimension + '-' + days"
						type="area"
						:chartData="chartData"
						:opts="chartOpts" />
				</view>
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
			dimension: 'newUsers',
			rawData: [],
			dimensionOptions: [
				{ label: '新增用户', value: 'newUsers', desc: '每日新增注册用户数（含家长/教师/后台）' },
				{ label: '活跃用户', value: 'activeUsers', desc: '每日登录过的用户数（来源 last_login_date）' },
				{ label: '累计用户', value: 'cumulative', desc: '以区间开始为起点的累计新增曲线' },
				{ label: '家长新增', value: 'newParents', desc: '每日新增家长用户' },
				{ label: '教师新增', value: 'newTeachers', desc: '每日新增教师用户' }
			],
			daysOptions: [
				{ label: '近 7 天', value: 7 },
				{ label: '近 30 天', value: 30 },
				{ label: '近 60 天', value: 60 },
				{ label: '近 90 天', value: 90 }
			],
			chartOpts: {
				color: ['#2979ff'],
				padding: [15, 15, 0, 15],
				enableScroll: false,
				legend: { show: true, position: 'top', fontSize: 12 },
				xAxis: { disableGrid: true, rotateLabel: true, labelCount: 8, itemCount: 12 },
				yAxis: { gridType: 'dash', dashLength: 2, splitNumber: 4, min: 0 },
				extra: {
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
		activeDimension() {
			return this.dimensionOptions.find(o => o.value === this.dimension) || this.dimensionOptions[0]
		},
		hasData() {
			return Array.isArray(this.rawData) && this.rawData.length > 0
		},
		seriesValues() {
			if (!this.hasData) return []
			if (this.dimension === 'cumulative') {
				let acc = 0
				return this.rawData.map(d => {
					acc += d.newUsers || 0
					return acc
				})
			}
			return this.rawData.map(d => d[this.dimension] || 0)
		},
		chartData() {
			if (!this.hasData) return {}
			return {
				categories: this.rawData.map(d => this.shortDate(d.date)),
				series: [
					{ name: this.activeDimension.label, data: this.seriesValues }
				]
			}
		},
		metrics() {
			const values = this.seriesValues
			if (!values.length) return { total: 0, avg: 0, peak: 0, peakDate: '' }
			const total = values.reduce((a, b) => a + b, 0)
			const avg = Math.round(total / values.length)
			let peak = 0
			let peakIndex = 0
			values.forEach((v, i) => {
				if (v > peak) { peak = v; peakIndex = i }
			})
			return {
				total,
				avg,
				peak,
				peakDate: this.rawData[peakIndex] ? this.rawData[peakIndex].date : ''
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
					this.errorMessage = res.message || '加载趋势数据失败'
					this.rawData = []
				}
			} catch (e) {
				if (e.errMsg && e.errMsg.indexOf('FUNCTION_NOT_FOUND') > -1) {
					this.errorMessage = 'houtai-stats 云对象尚未部署'
				} else {
					this.errorMessage = e.message || e.errMsg || '加载趋势数据失败'
				}
				this.rawData = []
			} finally {
				this.loading = false
			}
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
</style>
