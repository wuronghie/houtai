<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<input class="uni-search" type="text" v-model="query" @confirm="search"
					placeholder="搜索用户ID/用户名/昵称/手机号/邀请码" />
				<button class="uni-button hide-on-phone" type="default" size="mini"
					@click="search">{{$t('common.button.search')}}</button>
				<button class="uni-button" type="primary" size="mini"
					@click="navigateTo('./add')">{{$t('common.button.add')}}</button>
				<button class="uni-button" type="warn" size="mini" :disabled="!selectedIndexs.length"
					@click="delTable">{{$t('common.button.batchDelete')}}</button>
				<button class="uni-button" type="primary" size="mini" :disabled="!selectedIndexs.length"
					@click="openTagsPopup">{{$t('common.button.tagManager')}}</button>
				<!-- #ifdef H5 -->
				<button class="uni-button" type="primary" size="mini" @click="$refs.batchSms.open()">{{$t('common.button.sendSMS')}}</button>
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">{{$t('common.button.exportExcel')}}</button>
				</download-excel>
				<!-- #endif -->
			</view>
		</view>
		<view class="summary-bar">
			<view class="summary-item">
				<text class="summary-label">当前页</text>
				<text class="summary-value">{{ pageSummary.total }}</text>
			</view>
			<view class="summary-item">
				<text class="summary-label">家长</text>
				<text class="summary-value success">{{ pageSummary.parent }}</text>
			</view>
			<view class="summary-item">
				<text class="summary-label">老师</text>
				<text class="summary-value primary">{{ pageSummary.teacher }}</text>
			</view>
			<view class="summary-item">
				<text class="summary-label">后台账号</text>
				<text class="summary-value danger">{{ pageSummary.admin }}</text>
			</view>
			<view class="summary-item">
				<text class="summary-label">已完善资料</text>
				<text class="summary-value">{{ pageSummary.profileComplete }}</text>
			</view>
		</view>
		<view class="uni-container">
			<unicloud-db ref="udb" :collection="collectionList" :where="where"
				page-data="replace" :orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options }"
				:options="options" loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" :emptyText="error.message || $t('common.empty')" border stripe
					type="selection" @selection-change="selectionChange">
					<uni-tr>
						<uni-th align="center" filter-type="search" @filter-change="filterChange($event, '_id')">用户信息</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.user_type_localdata"
							@filter-change="filterChange($event, 'user_type')">账号类型</uni-th>
						<uni-th align="center">资料概览</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata"
							@filter-change="filterChange($event, 'status')">用户状态</uni-th>
						<uni-th align="center">联系信息</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.role_localdata"
							@filter-change="filterChange($event, 'role')">角色</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="tagsData"
							@filter-change="filterChange($event, 'tags')">用户标签</uni-th>
						<uni-th align="center">邀请信息</uni-th>
						<uni-th align="center">可登录应用</uni-th>
						<uni-th align="center" filter-type="timestamp"
							@filter-change="filterChange($event, 'last_login_date')" sortable
							@sort-change="sortChange($event, 'last_login_date')">最后登录时间</uni-th>
						<uni-th align="center" filter-type="timestamp"
							@filter-change="filterChange($event, 'register_date')" sortable
							@sort-change="sortChange($event, 'register_date')">注册时间</uni-th>
						<uni-th align="center">操作</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="left">
							<view class="cell-main">{{ item.nickname || item.username || '微信用户' }}</view>
							<view class="cell-sub">ID：{{ item._id }}</view>
							<view class="cell-sub" v-if="item.username">用户名：{{ item.username }}</view>
						</uni-td>
						<uni-td align="center">
							<uni-tag v-if="item.user_type === '家长'" type="success" size="small" text="家长"></uni-tag>
							<uni-tag v-else-if="item.user_type === '老师'" type="primary" size="small" text="老师"></uni-tag>
							<uni-tag v-else-if="item.user_type === '后台账号'" type="error" size="small" text="后台账号"></uni-tag>
							<uni-tag v-else size="small" :text="item.user_type || '普通用户'"></uni-tag>
						</uni-td>
						<uni-td align="left">
							<view class="cell-main">{{ item.profile_summary && item.profile_summary.title || '-' }}</view>
							<view class="cell-sub">{{ item.profile_summary && item.profile_summary.desc || '-' }}</view>
						</uni-td>
						<uni-td align="center">
							<uni-tag :type="getStatusTagType(item.status)" size="small" :text="item.status_text"></uni-tag>
						</uni-td>
						<uni-td align="left">
							<view class="cell-main">{{ item.mobile || '-' }}</view>
							<view class="cell-sub">微信号：{{ getWechatText(item) }}</view>
							<view class="cell-sub">{{ item.email || '未填写邮箱' }}</view>
						</uni-td>
						<uni-td align="center">{{ item.role_display || '-' }}</uni-td>
						<uni-td align="center">
							<block v-for="(tag,tagIndex) in item.tags" :key="tagIndex">
								<uni-tag type="primary" inverted size="small" :text="tag" v-if="item.tags" style="margin: 0 5px;"></uni-tag>
							</block>
						</uni-td>
						<uni-td align="left">
							<view class="cell-main">我的邀请码：{{ item.my_invite_code || '-' }}</view>
							<view class="cell-sub">绑定邀请人：{{ item.inviter_display || '未绑定' }}</view>
						</uni-td>
						<uni-td align="center">
							<uni-link v-if="item.dcloud_appid === undefined" :href="noAppidWhatShouldIDoLink">
								未绑定可登录应用<view class="uni-icons-help"></view>
							</uni-link>
							{{ item.dcloud_appid }}
						</uni-td>
						<uni-td align="center">
							<uni-dateformat :threshold="[0, 0]" :date="item.last_login_date"></uni-dateformat>
						</uni-td>
						<uni-td align="center">
							<uni-dateformat :threshold="[0, 0]" :date="item.register_date"></uni-dateformat>
						</uni-td>
						<uni-td align="center">
							<view class="uni-group">
								<button @click="navigateTo('./detail?id=' + item._id, false)" class="uni-button" size="mini"
									type="default">查看详情</button>
								<button @click="navigateTo('./edit?id=' + item._id, false)" class="uni-button" size="mini"
									type="primary">{{ $t('common.button.edit') }}</button>
								<button @click="confirmDelete(item._id)" class="uni-button" size="mini"
									type="warn">{{ $t('common.button.delete') }}</button>
							</view>
						</uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-iconn show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
		<!-- #ifndef H5 -->
		<fix-window />
		<!-- #endif -->
		<uni-popup ref="tagsPopup" type="center">
			<view class="tags-manager--x">
				<view class="tags-manager--header mb">管理标签</view>
				<uni-data-checkbox ref="checkbox" v-model="managerTags" class="mb ml" :multiple="true"
					collection="uni-id-tag" field="tagid as value, name as text"></uni-data-checkbox>
				<view class="uni-group">
					<button @click="managerMultiTag" class="uni-button" type="primary"
						style="margin-right: 75px;">保存</button>
				</view>
			</view>
		</uni-popup>
		<!-- #ifdef H5 -->
		<batch-sms ref="batchSms" toType="user" :receiver="smsReceiver" :condition="smsCondition"></batch-sms>
		<!-- #endif -->
	</view>
</template>

<script>
	import {
		enumConverter,
		filterToWhere
	} from '../../../js_sdk/validator/uni-id-users.js';
	import UniForms from "@/uni_modules/uni-forms/components/uni-forms/uni-forms";
	import UniFormsItem from "@/uni_modules/uni-forms/components/uni-forms-item/uni-forms-item";
	import UniEasyinput from "@/uni_modules/uni-easyinput/components/uni-easyinput/uni-easyinput";

	const db = uniCloud.database()
	// 表查询配置
	const dbOrderBy = 'last_login_date desc' // 排序字段
	const dbSearchFields = ['_id', 'username', 'nickname', 'mobile', 'email', 'my_invite_code'] // 支持模糊搜索的字段列表
	// 分页配置
	const pageSize = 20
	const pageCurrent = 1

	const orderByMapping = {
		"ascending": "asc",
		"descending": "desc"
	}

	export default {
		data() {
			return {
				collectionList: [ db.collection('uni-id-users').field('_id,ali_openid,apple_openid,avatar,avatar_file,comment,dcloud_appid,department_id,email,email_confirmed,gender,invite_time,inviter_uid,register_date,last_login_date,last_login_ip,mobile,mobile_confirmed,my_invite_code,nickname,role,score,status,username,wx_unionid,qq_unionid,tags,parent_info').getTemp(),db.collection('uni-id-roles').field('role_id, role_name').getTemp() ],
				query: '',
				where: '',
				orderby: dbOrderBy,
				orderByFieldName: "",
				selectedIndexs: [],
				pageSizeIndex: 0,
				pageSizeOption: [20, 50, 100, 500],
				pageSummary: {
					total: 0,
					parent: 0,
					teacher: 0,
					admin: 0,
					profileComplete: 0
				},
				tags: {},
				userTypeFilter: '',
				managerTags: [],
				queryTagid: '',
				queryUserId: '',
				options: {
					pageSize,
					pageCurrent,
					filterData: {
						"status_localdata": [{
								"text": "正常",
								"value": 0,
								"checked": true
							},
							{
								"text": "禁用",
								"value": 1
							},
							{
								"text": "审核中",
								"value": 2
							},
							{
								"text": "审核拒绝",
								"value": 3
							}
						],
						"user_type_localdata": [{
								"text": "家长",
								"value": "parent"
							},
							{
								"text": "老师",
								"value": "teacher"
							},
							{
								"text": "后台账号",
								"value": "admin"
							}
						],
						"role_localdata": [{
								"text": "家长角色(parent)",
								"value": "parent"
							},
							{
								"text": "老师角色(teacher)",
								"value": "teacher"
							},
							{
								"text": "后台角色(admin)",
								"value": "admin"
							}
						]
					},
					...enumConverter
				},
				imageStyles: {
					width: 64,
					height: 64
				},
				exportExcel: {
					"filename": "uni-id-users.xls",
					"type": "xls",
					"fields": {
						"用户名": "username",
						"手机号码": "mobile",
						"微信号": "wechat_display",
						"用户状态": "status",
						"邮箱": "email",
						"角色": "role",
						"last_login_date": "last_login_date"
					}
				},
				exportExcelData: [],
				noAppidWhatShouldIDoLink: 'https://uniapp.dcloud.net.cn/uniCloud/uni-id?id=makeup-dcloud-appid',
				smsCondition: {}
			}
		},
		onLoad(e) {
			this._filter = {}
			const tagid = e.tagid
			const userId = e.id

			if (tagid) {
				this.queryTagid = tagid
				const options = {
					filterType: "select",
					filter: [tagid]
				}
				this.filterChange(options, "tags")
			}

			if (userId) {
				this.queryUserId = userId
				const options = {
					filterType: "select",
					filter: [userId]
				}
				this.filterChange(options, "_id")
			}
		},
		onReady() {
			this.loadTags()
			if (!this.queryTagid && !this.queryUserId) {
				this.$refs.udb.loadData()
			}
		},
		computed: {
			tagsData() {
				const dynamic_data = []
				for (const key in this.tags) {
					const tag = {
						value: key,
						text: this.tags[key]
					}
					if (key === this.queryTagid) {
						tag.checked = true
					}
					dynamic_data.push(tag)
				}
				return dynamic_data
			},
			smsReceiver() {
				if (this.selectedIndexs.length) {
					let dataList = this.$refs.udb.dataList
					return this.selectedIndexs.map(i => dataList[i]._id)
				} else {
					return undefined;
				}
			}
		},
		methods: {
			getResultList(res) {
				if (res && Array.isArray(res.data)) return res.data
				if (res && res.result && Array.isArray(res.result.data)) return res.result.data
				return []
			},
			getStatusText(status) {
				const statusMap = {
					0: '正常',
					1: '禁用',
					2: '审核中',
					3: '审核拒绝'
				}
				return statusMap[Number(status)] || '未知'
			},
			getStatusTagType(status) {
				const typeMap = {
					0: 'success',
					1: 'error',
					2: 'warning',
					3: 'error'
				}
				return typeMap[Number(status)] || 'default'
			},
			resolveDisplayName(user = {}) {
				if (!user) return ''
				const parentInfo = user.parent_info || {}
				return parentInfo.real_name || user.nickname || user.username || user._id || ''
			},
			getWechatText(user = {}) {
				const parentInfo = user.parent_info || {}
				return parentInfo.contact_wechat || '-'
			},
			getProfileSummary(item) {
				if (!item) {
					return { title: '-', desc: '-' }
				}
				const parentInfo = item.parent_info || {}
				if (item.user_type === '家长') {
					const title = parentInfo.real_name || parentInfo.student_name || '未完善家长资料'
					const detailParts = [
						parentInfo.student_name ? `学生：${parentInfo.student_name}` : '',
						parentInfo.student_grade ? `年级：${parentInfo.student_grade}` : '',
						parentInfo.subject ? `科目：${parentInfo.subject}` : ''
					].filter(Boolean)
					return {
						title,
						desc: detailParts.length ? detailParts.join(' / ') : '未填写学生信息'
					}
				}
				if (item.user_type === '老师') {
					const title = item.nickname || item.username || '教师账号'
					return {
						title,
						desc: item.mobile ? `手机号：${item.mobile}` : '未填写手机号'
					}
				}
				return {
					title: item.username || item.nickname || '后台账号',
					desc: item.email || '未填写邮箱'
				}
			},
			onqueryload(data) {
				const inviterIds = Array.from(new Set(
					data
						.flatMap(item => Array.isArray(item.inviter_uid) ? item.inviter_uid : [])
						.filter(Boolean)
				))
				const inviterMap = {}
				const finishLoad = () => {
					this.pageSummary = {
						total: data.length,
						parent: data.filter(item => item.user_type === '家长').length,
						teacher: data.filter(item => item.user_type === '老师').length,
						admin: data.filter(item => item.user_type === '后台账号').length,
						profileComplete: data.filter(item => item.profile_summary && item.profile_summary.desc && !String(item.profile_summary.desc).includes('未')).length
					}
					this.exportExcelData = data
				}

				const formatData = () => {
					if (!data || !Array.isArray(data)) {
						console.warn('[system-user.list] formatData: data is not an array', data)
						return
					}
					for (let i = 0; i < data.length; i++) {
						let item = data[i]
						if (!item) {
							console.warn('[system-user.list] formatData: item is null/undefined at index', i)
							continue
						}
						// 兼容两种 role 结构：
						// 1）数组对象 [{role_id, role_name}]（uni-admin 默认）
						// 2）字符串数组 ['parent','teacher']（小程序端自定义）
						let roleNames = []
						if (Array.isArray(item.role)) {
							if (item.role.length && typeof item.role[0] === 'object' && item.role[0].role_name) {
								roleNames = item.role.map(r => r.role_name)
							} else {
								roleNames = item.role
							}
						} else if (typeof item.role === 'string' && item.role) {
							roleNames = [item.role]
						}
						item.role_display = roleNames.join('、') || '-'
						item.wechat_display = this.getWechatText(item)

						// 计算账号类型：家长 / 老师 / 后台账号
						// 由于当前业务中，大部分未标注角色的账号实际上是老师，这里将默认类型设为“老师”
						let userType = '老师'
						const roleStr = item.role_display || ''
						if (roleStr.includes('超级管理员') || roleStr.includes('admin')) {
							userType = '后台账号'
						} else if (roleStr.includes('teacher') || roleStr.includes('老师')) {
							userType = '老师'
						} else if (roleStr.includes('parent') || roleStr.includes('家长') || (item.parent_info && item.parent_info.real_name)) {
							userType = '家长'
						}
						item.user_type = userType
						item.status_text = this.getStatusText(item.status)
						// 确保 profile_summary 总是被设置
						item.profile_summary = this.getProfileSummary(item) || { title: '-', desc: '-' }
						const inviterId = Array.isArray(item.inviter_uid) && item.inviter_uid.length ? item.inviter_uid[0] : ''
						item.inviter_display = inviterId
							? (this.resolveDisplayName(inviterMap[inviterId]) || inviterId)
							: ''

						const tagsArr = item.tags && item.tags.map(tagId => this.tags[tagId])
						item.tags = tagsArr
						if (Array.isArray(item.dcloud_appid)) {
							item.dcloud_appid = item.dcloud_appid.join('、')
						}
						item.last_login_date = this.$formatDate(item.last_login_date)
						item.register_date = this.$formatDate(item.register_date)
					}
				}

				// 前端再按账号类型二次筛选，避免 user_type 参与数据库 where 导致查不到数据
				if (this.userTypeFilter) {
					for (let i = data.length - 1; i >= 0; i--) {
						if (data[i].user_type === '家长' && this.userTypeFilter === 'parent') continue
						if (data[i].user_type === '老师' && this.userTypeFilter === 'teacher') continue
						if (data[i].user_type === '后台账号' && this.userTypeFilter === 'admin') continue
						// 其他类型在筛选时都移除
						data.splice(i, 1)
					}
				}

				if (inviterIds.length) {
					db.collection('uni-id-users')
						.where({
							_id: db.command.in(inviterIds)
						})
						.field('_id,nickname,username,parent_info')
						.get()
						.then(res => {
							this.getResultList(res).forEach(user => {
								inviterMap[user._id] = user
							})
						})
						.catch(err => {
							console.error('[system-user.list] 查询邀请人信息失败:', err)
						})
						.finally(() => {
							formatData()
							finishLoad()
						})
					return
				}
				formatData()
				finishLoad()
			},
			changeSize(pageSize) {
				this.options.pageSize = pageSize
				this.options.pageCurrent = 1
				this.$nextTick(() => {
					this.loadData()
				})
			},
			openTagsPopup() {
				this.$refs.tagsPopup.open()
			},
			closeTagsPopup() {
				this.$refs.tagsPopup.close()
			},
			getWhere() {
				const query = this.query.trim()
				if (!query) {
					return ''
				}
				const queryRe = new RegExp(query, 'i')

				console.log(
					JSON.stringify(
						db.command.or(
							dbSearchFields.map(name => {
								return {
									[name]: queryRe
								}
							})
						)
					)
				)

				return db.command.or(
					dbSearchFields.map(name => {
						return {
							[name]: queryRe
						}
					})
				)
				return dbSearchFields.map(name => queryRe + '.test(' + name + ')').join(' || ')
			},
			search() {
				const newWhere = this.getWhere()

				this.where = newWhere
				// 下一帧拿到查询条件
				this.$nextTick(() => {
					this.loadData()
				})
			},
			loadData(clear = true) {
				this.$refs.udb.loadData({
					clear
				})
			},
			onPageChanged(e) {
				this.selectedIndexs.length = 0
				this.$refs.table.clearSelection()
				this.$refs.udb.loadData({
					current: e.current
				})
			},
			navigateTo(url, clear) {
				// clear 表示刷新列表时是否清除页码，true 表示刷新并回到列表第 1 页，默认为 true
				uni.navigateTo({
					url,
					events: {
						refreshData: () => {
							this.loadTags()
							this.loadData(clear)
						}
					}
				})
			},
			// 多选处理
			selectedItems() {
				let dataList = this.$refs.udb.dataList
				return this.selectedIndexs.map(i => dataList[i]._id)
			},
			// 批量删除
			delTable() {
				this.$refs.udb.remove(this.selectedItems(), {
					success: (res) => {
						this.$refs.table.clearSelection()
					}
				})
			},
			// 多选
			selectionChange(e) {
				this.selectedIndexs = e.detail.index
			},
			confirmDelete(id) {
				this.$refs.udb.remove(id, {
					success: (res) => {
						this.$refs.table.clearSelection()
					}
				})
			},
			sortChange(e, name) {
				this.orderByFieldName = name;
				if (e.order) {
					this.orderby = name + ' ' + orderByMapping[e.order]
				} else {
					this.orderby = ''
				}
				this.$refs.table.clearSelection()
				this.$nextTick(() => {
					this.$refs.udb.loadData()
				})
			},
			filterChange(e, name) {
				// 账号类型：只记录筛选值，在 onqueryload 里做前端过滤
				if (name === 'user_type') {
					if (e.filter && e.filter.length) {
						this.userTypeFilter = e.filter[0]
					} else {
						this.userTypeFilter = ''
					}
				} else {
					// 其他字段走原来的后端查询筛选逻辑
					this._filter[name] = {
						type: e.filterType,
						value: e.filter
					}
					let newWhere = filterToWhere(this._filter, db.command)
					if (Object.keys(newWhere).length) {
						this.where = newWhere
					} else {
						this.where = ''
					}

					// uni-sms-co 用于批量短信的筛选条件
					if (Object.keys(this._filter).length) {
						this.smsCondition = this._filter
					} else {
						this.smsCondition = {}
					}
				}

				this.$nextTick(() => {
					this.$refs.udb.loadData()
				})
			},
			loadTags() {
				db.collection('uni-id-tag').limit(500).get().then(res => {
					res.result.data.map(item => {
						this.$set(this.tags, item.tagid, item.name)
					})
				}).catch(err => {
					uni.showModal({
						title: '提示',
						content: err.message,
						showCancel: false
					})
				})
			},
			managerMultiTag() {
				const ids = this.selectedItems()

				db.collection('uni-id-users').where({
					_id: db.command.in(ids)
				}).update({
					tags: this.managerTags
				}).then(() => {
					uni.showToast({
						title: '修改标签成功',
						duration: 2000
					})
					this.$refs.table.clearSelection()
					this.managerTags = []
					this.loadData()
					this.closeTagsPopup()
				}).catch(err => {
					uni.showModal({
						content: err.message || '请求服务失败',
						showCancel: false
					})
				}).finally(err => {
					uni.hideLoading()
				})
			}
		}
	}
</script>

<style lang="scss">
	.summary-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		padding: 0 15px 12px;
	}

	.summary-item {
		min-width: 120px;
		padding: 10px 14px;
		background: #fff;
		border: 1px solid #f0f0f0;
		border-radius: 8px;
	}

	.summary-label {
		display: block;
		color: #999;
		font-size: 12px;
	}

	.summary-value {
		display: block;
		margin-top: 6px;
		color: #222;
		font-size: 20px;
		font-weight: 600;
	}

	.summary-value.success {
		color: #52c41a;
	}

	.summary-value.primary {
		color: #1677ff;
	}

	.summary-value.danger {
		color: #ff4d4f;
	}

	.cell-main {
		color: #222;
		font-size: 13px;
		line-height: 1.5;
		word-break: break-all;
	}

	.cell-sub {
		margin-top: 4px;
		color: #999;
		font-size: 12px;
		line-height: 1.4;
		word-break: break-all;
	}

	.tags-manager {

		&--x {
			width: 400px;
			padding: 40px 30px;
			border-radius: 5px;
			background-color: #fff;
		}

		&--header {
			font-size: 22px;
			color: #333;
			text-align: center;
		}
	}

	.mb {
		margin-bottom: 80px;
	}

	.ml {
		margin-left: 30px;
	}
</style>
