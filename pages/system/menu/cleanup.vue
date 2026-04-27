<template>
	<view class="fix-top-window">
		<view class="admin-page-header">
			<view class="admin-page-title-group">
				<text class="admin-page-title">菜单清理</text>
				<text class="admin-page-sub">禁用数据库 opendb-admin-menus 中的历史业务菜单（非物理删除，可恢复）</text>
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

			<view class="admin-card">
				<view class="admin-card-header">
					<view>
						<text class="admin-card-title">当前动态菜单（一级分组）</text>
						<view class="admin-card-sub">
							共 {{ total }} 条菜单记录，根分组 {{ roots.length }} 个。
							系统级菜单（system / uni-stat 开头）默认不可勾选。
						</view>
					</view>
					<view class="admin-btn-group">
						<button class="uni-button" size="mini" type="default" @click="selectAllCandidates">全选业务分组</button>
						<button class="uni-button" size="mini" type="default" @click="selected = []">取消选择</button>
						<button class="uni-button" size="mini" type="warn" :disabled="!selected.length || submitting" @click="confirmDisable">
							{{ submitting ? '提交中...' : '禁用所选（' + selected.length + '）' }}
						</button>
					</view>
				</view>

				<uni-table :loading="loading" border stripe emptyText="无动态菜单数据">
					<uni-tr>
						<uni-th align="center" width="60"></uni-th>
						<uni-th align="left">分组名称</uni-th>
						<uni-th align="left">menu_id</uni-th>
						<uni-th align="center" width="100">子菜单数</uni-th>
						<uni-th align="center" width="100">启用状态</uni-th>
						<uni-th align="center" width="110">类型</uni-th>
					</uni-tr>
					<uni-tr v-for="item in roots" :key="item._id">
						<uni-td align="center">
							<checkbox
								:value="item.menu_id"
								:checked="selected.indexOf(item.menu_id) > -1"
								:disabled="isSystem(item.menu_id)"
								@click.stop="toggle(item.menu_id, item)"
							/>
						</uni-td>
						<uni-td>{{ item.name }}</uni-td>
						<uni-td><text class="code">{{ item.menu_id }}</text></uni-td>
						<uni-td align="center">{{ item.childrenCount }}</uni-td>
						<uni-td align="center">
							<text class="audit-badge" :class="item.enable ? 'audit-badge-approved' : 'audit-badge-closed'">
								{{ item.enable ? '启用' : '已禁用' }}
							</text>
						</uni-td>
						<uni-td align="center">
							<text v-if="isSystem(item.menu_id)" class="admin-text-muted">系统</text>
							<text v-else class="admin-text-warning">业务</text>
						</uni-td>
					</uni-tr>
				</uni-table>

				<view class="tip">
					<text class="admin-text-muted">
						提示：禁用后菜单会立即从侧边栏消失。如需恢复，请去「系统管理 → 菜单管理」把 enable 改回 true。
						静态菜单（由 admin.config.js 提供）不受影响。
					</text>
				</view>
			</view>
		</view>

		<!-- #ifndef H5 -->
		<fix-window />
		<!-- #endif -->
	</view>
</template>

<script>
const SYSTEM_PREFIXES = ['system', 'uni-stat']

export default {
	data() {
		return {
			loading: false,
			submitting: false,
			errorMessage: '',
			total: 0,
			roots: [],
			selected: []
		}
	},
	onReady() {
		this.load()
	},
	methods: {
		isSystem(menuId) {
			if (!menuId) return false
			return SYSTEM_PREFIXES.some(p => menuId === p || menuId.indexOf(p + '-') === 0 || menuId.indexOf(p) === 0)
		},
		async load() {
			this.loading = true
			this.errorMessage = ''
			this.selected = []
			try {
				const stats = uniCloud.importObject('houtai-stats', { customUI: true })
				const res = await stats.listAdminMenus()
				if (res.code === 0 && res.data) {
					this.roots = res.data.roots || []
					this.total = res.data.total || 0
				} else {
					this.errorMessage = res.message || '加载失败'
				}
			} catch (e) {
				this.errorMessage = e.message || e.errMsg || '加载失败'
			} finally {
				this.loading = false
			}
		},
		toggle(menuId, item) {
			if (this.isSystem(menuId)) return
			const idx = this.selected.indexOf(menuId)
			if (idx > -1) {
				this.selected.splice(idx, 1)
			} else {
				this.selected.push(menuId)
			}
		},
		selectAllCandidates() {
			this.selected = this.roots
				.filter(r => !this.isSystem(r.menu_id) && r.enable)
				.map(r => r.menu_id)
		},
		confirmDisable() {
			if (!this.selected.length) return
			uni.showModal({
				title: '确认禁用',
				content: `即将禁用 ${this.selected.length} 个业务菜单分组（及其子菜单）。操作可在菜单管理页面恢复，是否继续？`,
				confirmText: '确认禁用',
				confirmColor: '#dd524d',
				success: (r) => {
					if (r.confirm) this.doDisable()
				}
			})
		},
		async doDisable() {
			this.submitting = true
			try {
				const stats = uniCloud.importObject('houtai-stats', { customUI: true })
				const res = await stats.disableAdminMenuTrees({ rootMenuIds: this.selected })
				if (res.code === 0) {
					uni.showToast({ title: `已禁用 ${res.data && res.data.affected || 0} 条菜单`, icon: 'success' })
					this.selected = []
					this.load()
				} else {
					uni.showToast({ title: res.message || '操作失败', icon: 'none' })
				}
			} catch (e) {
				uni.showToast({ title: e.message || e.errMsg || '操作失败', icon: 'none' })
			} finally {
				this.submitting = false
			}
		}
	}
}
</script>

<style>
.mb-m { margin-bottom: 16px; }
.code {
	font-family: Menlo, Consolas, monospace;
	font-size: 12px;
	color: #666;
	background: #f5f7fa;
	padding: 2px 6px;
	border-radius: 3px;
}
.tip {
	margin-top: 14px;
	padding: 10px 14px;
	background: #f8f9fb;
	border-radius: 6px;
	font-size: 12px;
	line-height: 1.6;
}
</style>
