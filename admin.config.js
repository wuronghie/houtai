export default {
	login: {
		url: '/uni_modules/uni-id-pages/pages/login/login-withpwd' // 登录页面路径
	},
	index: {
		url: '/pages/index/index' // 登录后跳转的第一个页面
	},
	error: {
		url: '/pages/error/404' // 404 Not Found 错误页面路径
	},
	navBar: { // 顶部导航
		logo: '/static/logo.png', // 左侧 Logo
		langs: [{
			text: '中文简体',
			lang: 'zh-Hans'
		}, {
			text: '中文繁體',
			lang: 'zh-Hant'
		}, {
			text: 'English',
			lang: 'en'
		}],
		themes: [{
			text: '默认',
			value: 'default'
		}, {
			text: '绿柔',
			value: 'green'
		}],
		debug: {
			enable: process.env.NODE_ENV !== 'production', //是否显示错误信息
			engine: [{ // 搜索引擎配置（每条错误信息后，会自动生成搜索链接，点击后跳转至搜索引擎）
				name: '百度',
				url: 'https://www.baidu.com/baidu?wd=ERR_MSG'
			}, {
				name: '谷歌',
				url: 'https://www.google.com/search?q=ERR_MSG'
			}]
		}
	},
	sideBar: { // 左侧菜单
		// 普通管理员(auditor)与超管可见全部静态菜单；删除能力由页面 $canDeleteData / schema 限制
		staticMenu: [{
			// 1. 数据统计
			menu_id: "biz-stats",
			text: '数据统计',
			icon: 'admin-icons-table',
			url: "",
			children: [{
				menu_id: "stats-overview",
				text: '注册概览',
				icon: 'admin-icons-table',
				value: '/pages/stats/overview'
			}, {
				menu_id: "stats-users",
				text: '用户明细',
				icon: 'admin-icons-table',
				value: '/pages/stats/users'
			}, {
				menu_id: "stats-trend",
				text: '趋势分析',
				icon: 'admin-icons-table',
				value: '/pages/stats/trend'
			}]
		}, {
			// 2. 用户管理
			menu_id: "biz-users",
			text: '用户管理',
			icon: 'admin-icons-people',
			url: "",
			children: [{
				menu_id: "system-user-list",
				text: '全部用户',
				icon: 'admin-icons-people',
				value: '/pages/system/user/list'
			}, {
				menu_id: "teacher-profiles-list",
				text: '教师档案',
				icon: 'admin-icons-table',
				value: '/pages/teacher-profiles/list'
			}, {
				menu_id: "teacher-wallet-list",
				text: '教师钱包',
				icon: 'admin-icons-table',
				value: '/pages/teacher-wallet/list'
			}, {
				menu_id: "teacher-transactions-list",
				text: '教师流水',
				icon: 'admin-icons-table',
				value: '/pages/teacher-transactions/list'
			}]
		}, {
			// 3. 审核中心
			menu_id: "audit-center",
			text: '审核中心',
			icon: 'admin-icons-message',
			url: "",
			children: [{
				menu_id: "audit-teachers",
				text: '教师审核',
				icon: 'admin-icons-table',
				value: '/pages/audit/teachers',
				permission: 'AUDIT_TEACHER'
			}, {
				menu_id: "refunds-list",
				text: '退款审核',
				icon: 'admin-icons-table',
				value: '/pages/refunds/list',
				permission: 'AUDIT_REFUND'
			}, {
				menu_id: "recruitment-list",
				text: '家长招募',
				icon: 'admin-icons-table',
				value: '/pages/recruitment/list',
				permission: 'AUDIT_RECRUITMENT'
			}]
		}, {
			// 4. 业务运营
			menu_id: "biz-ops",
			text: '业务运营',
			icon: 'admin-icons-table',
			url: "",
			children: [{
				menu_id: "appointments-list",
				text: '预约管理',
				icon: 'admin-icons-table',
				value: '/pages/appointments/list'
			}, {
				menu_id: "payment-orders-list",
				text: '支付订单',
				icon: 'admin-icons-table',
				value: '/pages/payment-orders/list'
			}, {
				menu_id: "teacher-schedule-list",
				text: '教师课表',
				icon: 'admin-icons-table',
				value: '/pages/teacher-schedule/list'
			}, {
				menu_id: "reviews-list",
				text: '评价管理',
				icon: 'admin-icons-table',
				value: '/pages/reviews/list'
			}]
		}, {
			// 5. 消息中心
			menu_id: "biz-messaging",
			text: '消息中心',
			icon: 'admin-icons-message',
			url: "",
			children: [{
				menu_id: "chat-conversations-list",
				text: '聊天会话',
				icon: 'admin-icons-table',
				value: '/pages/chat-conversations/list'
			}, {
				menu_id: "chat-messages-list",
				text: '聊天消息',
				icon: 'admin-icons-table',
				value: '/pages/chat-messages/list'
			}, {
				menu_id: "system-messages-list",
				text: '系统消息',
				icon: 'admin-icons-table',
				value: '/pages/system-messages/list'
			}]
		}, {
			// 6. 营销推广
			menu_id: "biz-marketing",
			text: '营销推广',
			icon: 'admin-icons-table',
			url: "",
			children: [{
				menu_id: "coupons-list",
				text: '优惠券模板',
				icon: 'admin-icons-table',
				value: '/pages/coupons/list'
			}, {
				menu_id: "coupon-activities-list",
				text: '优惠活动',
				icon: 'admin-icons-table',
				value: '/pages/coupon-activities/list'
			}, {
				menu_id: "coupon-issue-records",
				text: '自动发券记录',
				icon: 'admin-icons-table',
				value: '/pages/user-coupons/list?auto=1'
			}, {
				menu_id: "user-coupons-list",
				text: '用户优惠券',
				icon: 'admin-icons-table',
				value: '/pages/user-coupons/list'
			}, {
				menu_id: "teacher-favorites-list",
				text: '教师收藏',
				icon: 'admin-icons-table',
				value: '/pages/teacher-favorites/list'
			}]
		}, {
			// 7. 系统维护
			menu_id: "admin-maint",
			text: '系统维护',
			icon: 'admin-icons-eco',
			url: "",
			children: [{
				menu_id: "menu-cleanup",
				icon: 'admin-icons-table',
				text: '菜单清理',
				value: '/pages/system/menu/cleanup'
			}, {
				menu_id: "admin-doc",
				icon: 'admin-icons-doc',
				text: 'uni-admin 文档',
				value: 'https://uniapp.dcloud.net.cn/uniCloud/admin'
			}, {
				menu_id: "stat-doc",
				icon: 'admin-icons-help',
				text: 'uni 统计教程',
				value: 'https://uniapp.dcloud.net.cn/uni-stat-v2.html'
			}, {
				menu_id: "admin-pulgin",
				icon: 'admin-icons-pulgin',
				text: 'uni-admin 插件',
				value: 'https://ext.dcloud.net.cn/?cat1=7&cat2=74'
			}, {
				menu_id: "icons",
				text: '图标演示',
				icon: 'admin-icons-icon',
				value: '/pages/demo/icons/icons'
			}, {
				menu_id: "table",
				text: '表格演示',
				icon: 'admin-icons-table',
				value: '/pages/demo/table/table'
			}]
		}]
	},
	uniStat: {
		
	}
}
