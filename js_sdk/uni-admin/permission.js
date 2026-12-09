function bindPermissionHelpers(target) {
	target.$hasPermission = function hasPermission(name) {
		const permission = this.$uniIdPagesStore.store.userInfo.permission || []
		const role = this.$uniIdPagesStore.store.userInfo.role || []
		return role.indexOf('admin') > -1 || permission.indexOf(name) > -1
	}
	target.$hasRole = function hasRole(name) {
		const role = this.$uniIdPagesStore.store.userInfo.role || []
		return role.indexOf(name) > -1
	}
	target.$isSuperAdmin = function isSuperAdmin() {
		const role = this.$uniIdPagesStore.store.userInfo.role || []
		return role.indexOf('admin') > -1
	}
	/** 普通管理员：可看/可审，不可删 */
	target.$isAuditor = function isAuditor() {
		const role = this.$uniIdPagesStore.store.userInfo.role || []
		return role.indexOf('auditor') > -1
	}
	/** 仅超管可删除业务数据 */
	target.$canDeleteData = function canDeleteData() {
		return this.$isSuperAdmin()
	}
	target.$hasAnyPermission = function hasAnyPermission(names) {
		const list = Array.isArray(names) ? names : [names]
		return list.some((n) => this.$hasPermission(n))
	}
}

// #ifndef VUE3
export function initPermission(Vue) {
	bindPermissionHelpers(Vue.prototype)
}
// #endif

// #ifdef VUE3
export function initPermission(app) {
	bindPermissionHelpers(app.config.globalProperties)
}
// #endif
