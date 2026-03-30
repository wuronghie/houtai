const uniID = require('uni-id-common')
const PasswordUtils = require('uni-id-common/lib/utils/password')
const createConfig = require('uni-config-center')

function success(data = null, message = 'success') {
  return {
    code: 0,
    message,
    data,
    timestamp: Date.now()
  }
}

function error(message = 'error', code = -1, data = null) {
  return {
    code,
    message,
    data,
    timestamp: Date.now()
  }
}

module.exports = {
  _before() {
    const clientInfo = this.getClientInfo()
    this.uniID = uniID.createInstance({ clientInfo })
    // 获取 uni-id 配置
    const uniIdConfig = createConfig({
      pluginId: 'uni-id'
    })
    this.config = uniIdConfig.config()
  },

  /**
   * 管理员重置用户密码
   * @param {Object} params
   * @param {String} params.uid 用户ID（可选，不传则重置当前登录用户）
   * @param {String} params.username 用户名（可选）
   * @param {String} params.mobile 手机号（可选）
   * @param {String} params.email 邮箱（可选）
   * @param {String} params.newPassword 新密码（必填）
   * @returns {Object}
   */
  async resetPassword(params = {}) {
    const db = uniCloud.database()
    const { uid, username, mobile, email, newPassword } = params

    try {
      // 验证新密码
      if (!newPassword || newPassword.length < 6) {
        return error('新密码长度至少6位')
      }

      let targetUid = uid

      // 如果没有提供uid，根据用户名/手机号/邮箱查找
      if (!targetUid) {
        const where = {}
        if (username) {
          where.username = username
        } else if (mobile) {
          where.mobile = mobile
        } else if (email) {
          where.email = email
        } else {
          return error('请提供用户ID、用户名、手机号或邮箱')
        }

        const userRes = await db.collection('uni-id-users').where(where).get()
        if (!userRes.data || userRes.data.length === 0) {
          return error('用户不存在')
        }
        if (userRes.data.length > 1) {
          return error('找到多个匹配的用户，请使用用户ID')
        }
        targetUid = userRes.data[0]._id
      }

      // 生成新密码哈希
      const passwordUtils = new PasswordUtils({
        clientInfo: this.getClientInfo(),
        passwordSecret: this.config.passwordSecret
      })

      const { passwordHash, version } = passwordUtils.generatePasswordHash({
        password: newPassword
      })

      // 更新密码
      await db.collection('uni-id-users').doc(targetUid).update({
        password: passwordHash,
        password_secret_version: version,
        valid_token_date: Date.now() // 使所有现有token失效
      })

      console.log(`管理员已重置用户 ${targetUid} 的密码`)

      return success({
        uid: targetUid
      }, '密码重置成功')

    } catch (e) {
      console.error('[admin-reset-password] 重置密码失败', e)
      return error(e.message || '重置密码失败')
    }
  }
}

