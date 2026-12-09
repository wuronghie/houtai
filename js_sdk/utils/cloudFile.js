/** 支付宝云 fileID 转成后台 image 可加载的地址 */
const CDN_BASE_URL = 'https://env-00jy6xwsp3a5.normal.cloudstatic.cn'

export function displayImageUrl(fileId, fallback = '') {
	if (!fileId || typeof fileId !== 'string') return fallback || ''
	if (/^https?:\/\//i.test(fileId) || fileId.startsWith('wxfile://') || fileId.startsWith('data:')) {
		return fileId
	}
	if (fileId.startsWith('cloud://')) {
		const body = fileId.slice('cloud://'.length)
		const slash = body.indexOf('/')
		if (slash > 0 && CDN_BASE_URL.indexOf(body.slice(0, slash)) !== -1) {
			return CDN_BASE_URL + body.slice(slash)
		}
	}
	return fallback || ''
}
