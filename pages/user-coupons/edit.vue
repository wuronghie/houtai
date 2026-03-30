<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="user_id" label="用户ID" required>
        <uni-easyinput placeholder="填写家长/教师的 uid（uni-id-users._id）" v-model="formData.user_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="role" label="角色" required>
        <uni-data-checkbox v-model="formData.role" :localdata="formOptions.role_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="coupon_id" label="优惠券ID" required>
        <uni-easyinput placeholder="填写 coupons 表中对应券的 _id" v-model="formData.coupon_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="source" label="来源">
        <uni-data-checkbox v-model="formData.source" :localdata="formOptions.source_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="状态">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="order_id" label="订单ID">
        <uni-easyinput placeholder="如已使用，可填写关联的支付订单ID" v-model="formData.order_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="remark" label="备注">
        <uni-easyinput type="textarea" placeholder="备注信息（例如活动名称、运营说明）" v-model="formData.remark"></uni-easyinput>
      </uni-forms-item>
      <view class="uni-button-group">
        <button type="primary" class="uni-button" style="width: 120px;" @click="submit">保存修改</button>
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
    onLoad(e) {
      if (e.id) {
        const id = e.id
        this.formDataId = id
        this.getDetail(id)
      }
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
        // issue_time / use_time 一般由系统写入，这里不在前端修改
        delete payload.issue_time
        delete payload.use_time
        return db.collection(dbCollectionName).doc(this.formDataId).update(payload).then(() => {
          uni.showToast({ title: '修改成功' })
          this.getOpenerEventChannel().emit('refreshData')
          setTimeout(() => uni.navigateBack(), 500)
        }).catch(err => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        })
      },
      getDetail(id) {
        uni.showLoading({ mask: true })
        db.collection(dbCollectionName)
          .doc(id)
          .field("user_id,role,coupon_id,source,status,order_id,issue_time,use_time,remark")
          .get()
          .then(res => {
            const data = res.result.data[0]
            if (data) {
              this.formData = data
            }
          })
          .catch(err => {
            uni.showModal({
              content: err.message || '请求服务失败',
              showCancel: false
            })
          })
          .finally(() => {
            uni.hideLoading()
          })
      }
    }
  }
</script>

