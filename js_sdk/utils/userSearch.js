/**
 * 后台按昵称 / 用户名 / 手机号反查 uni-id-users._id
 * 用于各业务列表搜索、发券选人
 */

const db = uniCloud.database()

export function getDbResultList(res) {
	if (!res) return []
	if (Array.isArray(res.data)) return res.data
	if (res.result && Array.isArray(res.result.data)) return res.result.data
	if (Array.isArray(res)) return res
	return []
}

function escapeRegExp(str) {
	return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function looksLikeUserId(value) {
	return /^[a-zA-Z0-9_-]{16,}$/.test(String(value || '').trim())
}

function buildUserKeywordOr(kw) {
	const dbCmd = db.command
	const queryRe = new RegExp(escapeRegExp(kw), 'i')
	return dbCmd.or([
		{ _id: kw },
		{ nickname: queryRe },
		{ username: queryRe },
		{ mobile: queryRe },
		{ 'parent_info.real_name': queryRe },
		{ 'parent_info.student_name': queryRe }
	])
}

/**
 * 仅返回用户 ID 列表（含教师资料姓名命中）
 */
export async function resolveUserIdsByKeyword(keyword, options = {}) {
	const kw = String(keyword || '').trim()
	if (!kw) return []
	if (looksLikeUserId(kw)) return [kw]

	const {
		includeTeacherProfiles = true,
		limit = 100
	} = options
	const ids = new Set()

	try {
		const tasks = [
			db.collection('uni-id-users')
				.where(buildUserKeywordOr(kw))
				.field('_id')
				.limit(limit)
				.get()
		]
		if (includeTeacherProfiles) {
			const queryRe = new RegExp(escapeRegExp(kw), 'i')
			tasks.push(
				db.collection('teacher-profiles')
					.where(db.command.or([
						{ display_name: queryRe },
						{ real_name: queryRe },
						{ contact_mobile: queryRe }
					]))
					.field('teacher_id')
					.limit(limit)
					.get()
			)
		}
		const results = await Promise.all(tasks)
		getDbResultList(results[0]).forEach((u) => {
			if (u && u._id) ids.add(u._id)
		})
		if (results[1]) {
			getDbResultList(results[1]).forEach((p) => {
				if (p && p.teacher_id) ids.add(p.teacher_id)
			})
		}
	} catch (e) {
		console.warn('[userSearch] resolveUserIdsByKeyword failed:', e)
		// 降级：只查核心字段，避免嵌套字段导致整查失败
		try {
			const queryRe = new RegExp(escapeRegExp(kw), 'i')
			const res = await db.collection('uni-id-users')
				.where(db.command.or([
					{ _id: kw },
					{ nickname: queryRe },
					{ username: queryRe },
					{ mobile: queryRe }
				]))
				.field('_id')
				.limit(limit)
				.get()
			getDbResultList(res).forEach((u) => {
				if (u && u._id) ids.add(u._id)
			})
		} catch (e2) {
			console.warn('[userSearch] resolveUserIdsByKeyword fallback failed:', e2)
		}
	}
	return Array.from(ids)
}

function normalizeRole(role) {
	if (Array.isArray(role)) {
		if (role.includes('teacher')) return 'teacher'
		if (role.includes('parent')) return 'parent'
		return role[0] || ''
	}
	return role || ''
}

function matchRole(userRole, expectRole) {
	const actual = normalizeRole(userRole)
	const expect = normalizeRole(expectRole)
	if (!expect) return true
	if (actual === expect) return true
	// 角色未写入时：家长侧放行有 parent_info 的用户；教师侧不在这里判定
	if (!actual && expect === 'parent') return true
	return false
}

function mapUserRow(u) {
	const roleText = normalizeRole(u.role)
	const parentName = u.parent_info && (u.parent_info.real_name || u.parent_info.student_name)
	return {
		_id: u._id,
		nickname: u.nickname || '',
		username: u.username || '',
		wx_nickname: u.wx_nickname || '',
		mobile: u.mobile || (u.parent_info && u.parent_info.phone) || '',
		role: roleText,
		role_text: roleText === 'teacher' ? '教师' : roleText === 'parent' ? '家长' : (roleText || '未知'),
		display_name: u.nickname || parentName || u.username || u._id,
		parent_real_name: (u.parent_info && u.parent_info.real_name) || ''
	}
}

/**
 * 优先走云对象（服务端查库更稳），失败再降级客户端 DB
 */
async function searchUsersViaCloud(keyword, options = {}) {
	const {
		role = '',
		limit = 30
	} = options
	const couponCenter = uniCloud.importObject('coupon-center', { customUI: true })
	const res = await couponCenter.adminSearchUsers({
		keyword,
		role: normalizeRole(role),
		limit,
		isAdmin: true
	})
	if (!res || res.code !== 0) {
		throw new Error((res && res.message) || '云端搜索失败')
	}
	const list = (res.data && res.data.list) || []
	return Array.isArray(list) ? list : []
}

async function searchUsersViaClient(keyword, options = {}) {
	const kw = String(keyword || '').trim()
	const {
		role = '',
		limit = 30
	} = options
	const expectRole = normalizeRole(role)
	const queryRe = new RegExp(escapeRegExp(kw), 'i')

	let list = []
	let lastError = null

	try {
		const res = await db.collection('uni-id-users')
			.where(buildUserKeywordOr(kw))
			.field('_id,nickname,username,mobile,role,parent_info')
			.limit(Math.max(limit * 3, 60))
			.get()
		list = getDbResultList(res)
	} catch (e) {
		lastError = e
		console.warn('[userSearch] searchUsersViaClient primary failed:', e)
		try {
			const res = await db.collection('uni-id-users')
				.where(db.command.or([
					{ _id: kw },
					{ nickname: queryRe },
					{ username: queryRe },
					{ mobile: queryRe }
				]))
				.field('_id,nickname,username,mobile,role')
				.limit(Math.max(limit * 3, 60))
				.get()
			list = getDbResultList(res)
			lastError = null
		} catch (e2) {
			lastError = e2
			console.warn('[userSearch] searchUsersViaClient fallback failed:', e2)
		}
	}

	if (expectRole !== 'parent') {
		try {
			const profileRes = await db.collection('teacher-profiles')
				.where(db.command.or([
					{ display_name: queryRe },
					{ real_name: queryRe },
					{ contact_mobile: queryRe }
				]))
				.field('teacher_id,display_name,contact_mobile')
				.limit(limit)
				.get()
			const profiles = getDbResultList(profileRes)
			const existIds = new Set(list.map((u) => u._id))
			const missingIds = profiles
				.map((p) => p.teacher_id)
				.filter((id) => id && !existIds.has(id))
			if (missingIds.length) {
				const usersRes = await db.collection('uni-id-users')
					.where({ _id: db.command.in(missingIds) })
					.field('_id,nickname,username,mobile,role,parent_info')
					.limit(limit)
					.get()
				const extraUsers = getDbResultList(usersRes)
				const profileNameMap = {}
				profiles.forEach((p) => {
					if (p.teacher_id) profileNameMap[p.teacher_id] = p
				})
				extraUsers.forEach((u) => {
					const p = profileNameMap[u._id]
					if (p && !u.nickname && p.display_name) u.nickname = p.display_name
					if (p && !u.mobile && p.contact_mobile) u.mobile = p.contact_mobile
					if (!u.role) u.role = 'teacher'
					list.push(u)
				})
			}
		} catch (e) {
			console.warn('[userSearch] teacher-profiles supplement failed:', e)
		}
	}

	if (lastError && !list.length) {
		const msg = (lastError && (lastError.message || lastError.errMsg)) || '查询用户失败'
		throw new Error(msg)
	}

	if (expectRole === 'parent' || expectRole === 'teacher') {
		const filtered = list.filter((u) => matchRole(u.role, expectRole))
		list = filtered.length ? filtered : list
	}

	return list.slice(0, limit).map(mapUserRow)
}

/**
 * 发券等场景：按关键字查用户详情列表
 */
export async function searchUsersByKeyword(keyword, options = {}) {
	const kw = String(keyword || '').trim()
	if (!kw) return []

	try {
		const cloudList = await searchUsersViaCloud(kw, options)
		if (cloudList.length) return cloudList
		// 云端空结果再试客户端，避免云对象未部署时误判
		return await searchUsersViaClient(kw, options)
	} catch (cloudErr) {
		console.warn('[userSearch] cloud search failed, fallback client:', cloudErr)
		return searchUsersViaClient(kw, options)
	}
}

/**
 * 把反查到的 userIds 追加进 or 条件（parent_id / teacher_id / user_id 等）
 */
export function pushUserIdMatchConditions(orParts, userIds, fields = []) {
	const dbCmd = db.command
	if (!userIds || !userIds.length || !fields.length) return orParts
	fields.forEach((field) => {
		orParts.push({ [field]: dbCmd.in(userIds) })
	})
	return orParts
}
