<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="user_id" label="用户ID" required>
        <uni-easyinput placeholder="填写家长/教师的 uid（uni-id-users._id），仅用于手动定向发放" v-model="formData.user_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="role" label="角色" required>
        <uni-data-checkbox v-model="formData.role" :localdata="formOptions.role_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="coupon_id" label="优惠券" required>
        <uni-data-select
          v-model="formData.coupon_id"
          :localdata="formOptions.coupon_localdata"
          placeholder="请选择优惠券模板"
        ></uni-data-select>
      </uni-forms-item>
      <uni-forms-item name="source" label="来源">
        <uni-data-checkbox v-model="formData.source" :localdata="formOptions.source_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="状态">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="remark" label="备注">
        <uni-easyinput type="textarea" placeholder="备注信息（例如活动名称、运营说明）" v-model="formData.remark"></uni-easyinput>
      </uni-forms-item>
      <view class="uni-button-group">
        <button type="primary" class="uni-button" style="width: 120px;" @click="submit">发放优惠券</button>
        <navigator open-type="navigateBack" style="margin-left: 15px;">
          <button class="uni-button" style="width: 100px;">返回</button>
        </navigator>
      </view>
    </uni-forms>
  </view>
</template>

<script>
  import { validator } from '../../js_sdk/validator/user-coupons.js';

  const db = uniCloud.database();
  const dbCollectionName = 'user-coupons';

  function getValidator(fields) {
    const result = {}
    for (let key in validator) {
      if (fields.includes(key)) {
        result[key] = validator[key]
      }
    }
    return result
  }

  export default {
    data() {
      const formData = {
        user_id: '',
        role: 'parent',
        coupon_id: '',
        source: 'manual',
        status: 'unused',
        order_id: '',
        issue_time: null,
        use_time: null,
        remark: ''
      }
      return {
        formData,
        formOptions: {
          coupon_localdata: [],
          role_localdata: [
            { value: 'parent', text: '家长' },
            { value: 'teacher', text: '教师' }
          ],
          source_localdata: [
            { value: 'system', text: '系统' },
            { value: 'invite', text: '邀请奖励' },
            { value: 'manual', text: '手动发放' }
          ],
          status_localdata: [
            { value: 'unused', text: '未使用' },
            { value: 'used', text: '已使用' },
            { value: 'expired', text: '已过期' }
          ]
        },
        rules: {
          ...getValidator(Object.keys(formData))
        }
      }
    },
    onLoad() {
      // 加载可选优惠券模板，便于直接选择而不是手填ID
      db.collection('coupons')
        .field('name,_id,status')
        .get()
        .then(res => {
          const list = (res.result && res.result.data) || []
          this.formOptions.coupon_localdata = list.map(item => ({
            value: item._id,
            text: item.name + (item.status === 'inactive' ? '（已停用）' : '')
          }))
        })
        .catch(err => {
          uni.showModal({
            content: err.message || '加载优惠券模板失败',
            showCancel: false
          })
        })
    },
    onReady() {
      this.$refs.form.setRules(this.rules)
    },
    methods: {
      submit() {
        uni.showLoading({ mask: true })
        this.$refs.form.validate().then(res => {
          return this.submitForm(res)
        }).catch(() => {
        }).finally(() => {
          uni.hideLoading()
        })
      },
      submitForm(value) {
        const payload = { ...value }
        // issue_time 由 schema 默认生成，这里不必手动设置
        delete payload.issue_time
        delete payload.use_time
        delete payload.order_id
        return db.collection(dbCollectionName).add(payload).then(async () => {
          // 发放成功后，发送一条系统消息通知用户
          try {
            // 从已加载的模板列表中找到优惠券名称
            const couponItem = (this.formOptions.coupon_localdata || []).find(
              c => c.value === payload.coupon_id
            )
            const couponName = couponItem ? couponItem.text.replace('（已停用）', '') : '优惠券'

            await db.collection('system-messages').add({
              user_id: payload.user_id,
              type: 'system',
              title: '您收到一张新的优惠券',
              content: `优惠券：${couponName}，请在“我的优惠券”中查看并在有效期内使用。`,
              action: {
                type: 'navigate',
                path: '/pages/coupon/list',
                params: {}
              }
            })
          } catch (msgErr) {
            console.error('[user-coupons/add] 发送系统消息失败:', msgErr)
          }

          uni.showToast({ title: '发放成功' })
          this.getOpenerEventChannel().emit('refreshData')
          setTimeout(() => uni.navigateBack(), 500)
        }).catch(err => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        })
      }
    }
  }
</script>

