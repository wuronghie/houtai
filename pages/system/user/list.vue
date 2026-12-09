<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<input class="uni-search" type="text" v-model="query" @confirm="search"
					placeholder="搜索用户ID/用户名/昵称/手机号/邀请码/教师姓名" />
				<button class="uni-button hide-on-phone" type="default" size="mini"
					@click="search">{{$t('common.button.search')}}</button>
				<button class="uni-button" type="primary" size="mini"
					@click="navigateTo('./add')">{{$t('common.button.add')}}</button>
				<button class="uni-button" type="warn" size="mini" :disabled="!selectedIndexs.length"
					@click="delTable" v-if="$canDeleteData()">{{$t('common.button.batchDelete')}}</button>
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
		<view class="quick-view-bar">
			<text class="quick-view-label">快捷视图：</text>
			<text
				v-for="view in quickViews"
				:key="view.value"
				class="quick-view-pill"
				:class="{ active: activeQuickView === view.value }"
				@click="switchQuickView(view.value)"
			>{{ view.label }}</text>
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
			<unicloud-db ref="udb" collection="uni-id-users" :field="userField" :where="where"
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
							<view class="cell-main">
								<text>{{ item.teacher_display_name || item.nickname || item.username || '微信用户' }}</text>
								<text v-if="item.gender === 1" class="gender-chip male">男</text>
								<text v-else-if="item.gender === 2" class="gender-chip female">女</text>
								<text v-else class="gender-chip unknown">性别未填</text>
							</view>
							<view class="cell-sub" v-if="item.teacher_display_name && item.teacher_display_name !== item.nickname">微信昵称：{{ item.nickname || '-' }}</view>
							<view class="cell-sub id-copy" @click.stop="copyText(item._id, '用户ID')" title="点击复制用户ID">ID：{{ item._id }}</view>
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
						<view v-if="item.mobile_display && item.mobile_display !== '-'" class="cell-main mobile-line">
							<text class="mobile-val">{{ item.mobile_display }}</text>
							<text class="copy-btn" @click.stop="copyText(item.mobile_display, '手机号')">复制</text>
							<text class="copy-btn call-btn" @click.stop="callMobile(item.mobile_display)">拨号</text>
						</view>
						<view v-else class="cell-main mobile-line">
							<text class="mobile-empty">手机号：未填写</text>
						</view>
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
							<view class="uni-group action-btns">
								<button @click="navigateTo('./detail?id=' + item._id, false)" class="uni-button" size="mini"
									type="default">详情</button>
								<button @click="navigateTo('./edit?id=' + item._id, false)" class="uni-button" size="mini"
									type="primary">{{ $t('common.button.edit') }}</button>
								<button
									v-if="Number(item.status) === 0"
									@click="toggleStatus(item)"
									class="uni-button" size="mini" type="warn">禁用</button>
								<button
									v-else-if="Number(item.status) === 1"
									@click="toggleStatus(item)"
									class="uni-button" size="mini" type="primary">启用</button>
								<button @click="confirmDelete(item._id)" class="uni-button" size="mini"
									type="warn" v-if="$canDeleteData()">{{ $t('common.button.delete') }}</button>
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
	
import { requireDeleteAccess } from '@/js_sdk/utils/requireAuditAccess.js'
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
	const dbSearchFields = ['_id', 'username', 'nickname', 'wx_nickname', 'mobile', 'email', 'my_invite_code'] // 支持模糊搜索的字段列表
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
				// 单表查询，保留 role 原值。联 uni-id-roles 会把 parent/teacher 清掉，只传一个 getTemp 又会触发 split 报错
				userField: '_id,ali_openid,apple_openid,avatar,avatar_file,comment,dcloud_appid,department_id,email,email_confirmed,gender,invite_time,inviter_uid,register_date,last_login_date,last_login_ip,mobile,mobile_confirmed,my_invite_code,nickname,role,score,status,username,wx_unionid,qq_unionid,tags,parent_info',
				query: '',
				where: '',
				teacherSearchUserIds: [],
				teacherSearchQuery: '',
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
				activeQuickView: 'all',
				quickViews: [
					{ label: '全部', value: 'all' },
					{ label: '家长', value: 'parent' },
					{ label: '教师', value: 'teacher' },
					{ label: '后台账号', value: 'admin' },
					{ label: '已禁用', value: 'disabled' },
					{ label: '近 30 天注册', value: 'recent30' },
					{ label: '7 天未登录', value: 'inactive7' }
				],
				quickViewWhere: '',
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
						"用户ID": "_id",
						"昵称": "nickname",
						"用户名": "username",
						"账号类型": "user_type",
					"联系手机号": "mobile_display",
					"账号手机号": "mobile",
						"用户状态": "status_text",
						"邮箱": "email",
						"角色": "role_display",
						"注册时间": "register_date",
						"最近登录": "last_login_date"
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
			getGenderText(gender) {
				if (gender === 1 || gender === '1' || gender === 'male') return '男'
				if (gender === 2 || gender === '2' || gender === 'female') return '女'
				return ''
			},
			collectRoleTokens(role) {
				const tokens = []
				const push = (value) => {
					if (value == null || value === '') return
					const text = String(value).trim()
					if (text) tokens.push(text)
				}
				const list = Array.isArray(role) ? role : (role ? [role] : [])
				list.forEach((item) => {
					if (typeof item === 'string') {
						push(item)
						return
					}
					if (item && typeof item === 'object') {
						push(item.role_id)
						push(item.role_name)
					}
				})
				return tokens
			},
			formatRoleDisplay(tokens) {
				const labelMap = {
					parent: '家长',
					teacher: '教师',
					admin: '管理员'
				}
				const labels = (tokens || []).map(token => labelMap[token] || token)
				return labels.length ? labels.join('、') : '-'
			},
			resolveUserType(item, roleTokens) {
				const tokens = roleTokens || this.collectRoleTokens(item && item.role)
				const has = (...keys) => tokens.some(token => keys.indexOf(token) > -1)
				if (has('admin', '超级管理员')) return '后台账号'
				if (has('teacher', '老师', '教师')) return '老师'
				if (has('parent', '家长')) return '家长'
				const info = item && item.parent_info
				if (info && typeof info === 'object') {
					const filled = Object.keys(info).some(key => info[key])
					if (filled) return '家长'
				}
				return '未分配'
			},
			resolveDisplayName(user = {}) {
				if (!user) return ''
				const parentInfo = user.parent_info || {}
				return parentInfo.real_name || user.nickname || user.username || user._id || ''
			},
			getMobileText(user = {}) {
				// 联系手机号优先级：家长填写的 phone > 教师填写的 contact_mobile > uni-id 绑定的 mobile
				const parentInfo = user.parent_info || {}
				if (user.user_type === '家长') {
					return parentInfo.phone || user.mobile || '-'
				}
				if (user.user_type === '老师') {
					return user.teacher_mobile || user.mobile || parentInfo.phone || '-'
				}
				return user.mobile || parentInfo.phone || '-'
			},
			async resolveTeacherSearchUserIds(query) {
				const keyword = String(query || '').trim()
				if (!keyword) return []
				try {
					const queryRe = new RegExp(keyword, 'i')
					const res = await db.collection('teacher-profiles')
						.where(db.command.or([
							{ display_name: queryRe },
							{ real_name: queryRe },
							{ contact_mobile: queryRe }
						]))
						.field('teacher_id')
						.limit(100)
						.get()
					return this.getResultList(res).map(item => item.teacher_id).filter(Boolean)
				} catch (e) {
					console.warn('[system-user.list] 教师姓名搜索失败:', e)
					return []
				}
			},
			callMobile(mobile) {
				if (!mobile || mobile === '-') return
				// H5 端直接跳 tel:；其它端降级为复制
				// #ifdef H5
				window.location.href = 'tel:' + mobile
				return
				// #endif
				// #ifndef H5
				uni.setClipboardData({
					data: String(mobile),
					success: () => uni.showToast({ title: '手机号已复制', icon: 'success' }),
					fail: () => uni.showToast({ title: '复制失败', icon: 'none' })
				})
				// #endif
			},
			copyText(value, label) {
				if (!value || value === '-') return
				uni.setClipboardData({
					data: String(value),
					success: () => {
						uni.showToast({ title: (label || '') + '已复制', icon: 'success' })
					},
					fail: () => {
						uni.showToast({ title: '复制失败', icon: 'none' })
					}
				})
			},
			getProfileSummary(item) {
				if (!item) {
					return { title: '-', desc: '-' }
				}
				const parentInfo = item.parent_info || {}
				if (item.user_type === '家长') {
					const title = parentInfo.real_name || parentInfo.student_name || '未完善家长资料'
					const studentGenderText = this.getGenderText(parentInfo.student_gender)
					const detailParts = [
						parentInfo.student_name ? `学生：${parentInfo.student_name}` : '',
						studentGenderText ? `性别：${studentGenderText}` : '',
						parentInfo.student_grade ? `年级：${parentInfo.student_grade}` : '',
						parentInfo.subject ? `科目：${parentInfo.subject}` : ''
					].filter(Boolean)
					return {
						title,
						desc: detailParts.length ? detailParts.join(' / ') : '未填写学生信息'
					}
				}
				if (item.user_type === '老师') {
					const title = item.teacher_display_name || item.nickname || item.username || '教师账号'
					return {
						title,
						desc: item.mobile_display && item.mobile_display !== '-'
							? `手机号：${item.mobile_display}`
							: item.mobile ? `手机号：${item.mobile}` : '未填写手机号'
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

			const teacherProfileMap = {}
			const enrichTeacherContact = () => {
			const teacherIds = data
				.filter(item => item.user_type === '老师')
				.map(item => item._id)
			if (!teacherIds.length) return Promise.resolve()
			return db.collection('teacher-profiles')
				.where({ teacher_id: db.command.in(teacherIds) })
				.field('teacher_id,display_name,real_name,contact_mobile')
				.limit(teacherIds.length)
				.get()
				.then(res => {
					this.getResultList(res).forEach(p => {
						if (p && p.teacher_id) {
							teacherProfileMap[p.teacher_id] = p
						}
					})
					data.forEach(item => {
						if (item.user_type === '老师') {
							const teacherProfile = teacherProfileMap[item._id] || {}
							item.teacher_mobile = teacherProfile.contact_mobile || ''
							item.teacher_display_name = teacherProfile.display_name || teacherProfile.real_name || ''
						}
						item.mobile_display = this.getMobileText(item)
						if (item.user_type === '老师') {
							item.profile_summary = this.getProfileSummary(item) || { title: '-', desc: '-' }
						}
					})
				})
				.catch(err => {
					console.warn('[system-user.list] 加载教师联系方式失败', err)
				})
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
						const roleTokens = this.collectRoleTokens(item.role)
						item.role_display = this.formatRoleDisplay(roleTokens)
						// 以登录时写入的 role 为准。家长未完善资料时 parent_info 为空，不能据此当成老师
						item.user_type = this.resolveUserType(item, roleTokens)
					item.status_text = this.getStatusText(item.status)
					item.mobile_display = this.getMobileText(item)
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
						enrichTeacherContact().then(finishLoad)
					})
				return
			}
			formatData()
			enrichTeacherContact().then(finishLoad)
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
				const parts = []
				if (query) {
					const queryRe = new RegExp(query, 'i')
					const searchParts = [
						{ _id: query },
						...dbSearchFields.map(name => ({ [name]: queryRe }))
					]
					if (this.teacherSearchQuery === query && this.teacherSearchUserIds.length) {
						searchParts.push({ _id: db.command.in(this.teacherSearchUserIds) })
					}
					parts.push(db.command.or(searchParts))
				}
				if (this.quickViewWhere) {
					parts.push(this.quickViewWhere)
				}
				if (!parts.length) return ''
				if (parts.length === 1) return parts[0]
				return db.command.and(parts)
			},
			buildQuickViewWhere(view) {
				const cmd = db.command
				const DAY_MS = 24 * 60 * 60 * 1000
				const now = Date.now()
				if (view === 'parent') {
					return { role: 'parent' }
				}
				if (view === 'teacher') {
					return { role: 'teacher' }
				}
				if (view === 'admin') {
					return { role: 'admin' }
				}
				if (view === 'disabled') {
					return { status: 1 }
				}
				if (view === 'recent30') {
					return { register_date: cmd.gte(now - 30 * DAY_MS) }
				}
				if (view === 'inactive7') {
					return cmd.or([
						{ last_login_date: cmd.exists(false) },
						{ last_login_date: cmd.lt(now - 7 * DAY_MS) }
					])
				}
				return ''
			},
			switchQuickView(value) {
				this.activeQuickView = value
				this.quickViewWhere = value === 'all' ? '' : this.buildQuickViewWhere(value)
				this.userTypeFilter = ''
				this.where = this.getWhere()
				this.$nextTick(() => this.loadData())
			},
			async toggleStatus(item) {
				const target = Number(item.status) === 0 ? 1 : 0
				const verb = target === 1 ? '禁用' : '启用'
				const confirmed = await new Promise(resolve => {
					uni.showModal({
						title: '确认' + verb,
						content: `确认${verb}用户「${item.nickname || item.username || item._id}」？`,
						success: r => resolve(r.confirm),
						fail: () => resolve(false)
					})
				})
				if (!confirmed) return
				try {
					const res = await db.collection('uni-id-users').doc(item._id).update({ status: target })
					const updated = res.updated || (res.result && res.result.updated) || 0
					if (updated > 0) {
						uni.showToast({ title: verb + '成功', icon: 'success' })
						this.loadData(false)
					} else {
						uni.showToast({ title: '未更新任何数据', icon: 'none' })
					}
				} catch (e) {
					uni.showModal({
						title: '操作失败',
						content: e.message || e.errMsg || '未知错误',
						showCancel: false
					})
				}
			},
			async search() {
				const query = this.query.trim()
				this.teacherSearchQuery = query
				this.teacherSearchUserIds = await this.resolveTeacherSearchUserIds(query)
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
        if (!requireDeleteAccess(this)) return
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
        if (!requireDeleteAccess(this)) return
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
					const list = (res.result && res.result.data) || res.data || []
					list.forEach(item => {
						this.$set(this.tags, item.tagid, item.name)
					})
				}).catch(err => {
					// 标签加载失败不阻断用户列表；普通管理员无标签读权限时仅静默
					console.warn('[system-user.list] 加载标签失败:', err && err.message)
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
	.quick-view-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 10px 15px 0;
	}

	.quick-view-label {
		font-size: 13px;
		color: #666;
	}

	.quick-view-pill {
		padding: 5px 14px;
		font-size: 13px;
		border-radius: 999px;
		background: #f0f2f5;
		color: #555;
		cursor: pointer;
		transition: background 0.2s, color 0.2s;
		user-select: none;
	}

	.quick-view-pill:hover {
		background: #e4e7ed;
	}

	.quick-view-pill.active {
		background: #2979ff;
		color: #fff;
	}

	.action-btns {
		flex-wrap: wrap;
		gap: 4px;
	}

	.summary-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		padding: 10px 15px 12px;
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

	.gender-chip {
		display: inline-block;
		margin-left: 6px;
		padding: 1px 6px;
		border-radius: 10px;
		font-size: 11px;
		line-height: 1.5;
		font-weight: 500;
		vertical-align: middle;
	}

	.gender-chip.male {
		background: #e6f4ff;
		color: #1677ff;
		border: 1px solid #b3d8ff;
	}

	.gender-chip.female {
		background: #fff0f6;
		color: #eb2f96;
		border: 1px solid #ffadd2;
	}

	.gender-chip.unknown {
		background: #f5f5f5;
		color: #999;
		border: 1px solid #e5e5e5;
	}

	.cell-sub {
		margin-top: 4px;
		color: #999;
		font-size: 12px;
		line-height: 1.4;
		word-break: break-all;
	}

	.cell-sub.id-copy {
		color: #2979ff;
		cursor: pointer;
		user-select: none;
	}

	.cell-sub.id-copy:hover {
		text-decoration: underline;
	}

	.mobile-line {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 4px;
	}

	.mobile-val {
		color: #222;
		font-weight: 500;
		font-family: Menlo, Consolas, monospace;
		font-size: 14px;
	}

	.mobile-empty {
		color: #bbb;
	}

	.call-btn {
		color: #19be6b !important;
		border-color: #19be6b !important;
	}

	.copy-btn {
		margin-left: 4px;
		padding: 0 6px;
		font-size: 11px;
		color: #2979ff;
		border: 1px solid #2979ff;
		border-radius: 3px;
		cursor: pointer;
		user-select: none;
	}

	.copy-btn:hover {
		background: #2979ff;
		color: #fff;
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
