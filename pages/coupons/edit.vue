<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="name" label="名称" required>
        <uni-easyinput placeholder="如：新用户立减10元" v-model="formData.name"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="description" label="说明">
        <uni-easyinput type="textarea" placeholder="优惠说明，将展示给用户" v-model="formData.description"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="type" label="类型" required>
        <uni-data-checkbox v-model="formData.type" :localdata="formOptions.type_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item v-if="formData.type === 'amount'" name="amount" label="减免金额(元)" required>
        <uni-easyinput type="number" placeholder="例如：10" v-model="formData.amount"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item v-if="formData.type === 'discount'" name="discount" label="折扣比例" required>
        <uni-easyinput type="number" placeholder="例如：0.9 表示9折" v-model="formData.discount"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="min_spend" label="最低消费(元)">
        <uni-easyinput type="number" placeholder="订单满多少金额可用，可为空" v-model="formData.min_spend"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="is_invite_reward" label="邀请奖励自动发放">
        <switch v-model="formData.is_invite_reward"></switch>
      </uni-forms-item>
      <uni-forms-item name="target_role" label="适用角色" required>
        <uni-data-checkbox v-model="formData.target_role" :localdata="formOptions.target_role_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="状态" required>
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="valid_from" label="开始日期">
        <uni-datetime-picker type="date" v-model="formData.valid_from"></uni-datetime-picker>
      </uni-forms-item>
      <uni-forms-item name="valid_to" label="结束日期">
        <uni-datetime-picker type="date" v-model="formData.valid_to"></uni-datetime-picker>
      </uni-forms-item>
      <view class="uni-button-group">
        <button type="primary" class="uni-button" style="width: 100px;" @click="submit">提交</button>
        <navigator open-type="navigateBack" style="margin-left: 15px;">
          <button class="uni-button" style="width: 100px;">返回</button>
        </navigator>
      </view>
    </uni-forms>
  </view>
</template>

<script>
  import { validator } from '../../js_sdk/validator/coupons.js';

  const db = uniCloud.database();
  const dbCollectionName = 'coupons';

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
        name: '',
        description: '',
        type: 'amount',
        amount: null,
        discount: null,
        min_spend: null,
        is_invite_reward: false,
        valid_from: null,
        valid_to: null,
        target_role: 'parent',
        status: 'active'
      }
      return {
        formData,
        formOptions: {
          type_localdata: [
            { value: 'amount', text: '满减金额' },
            { value: 'discount', text: '折扣' }
          ],
          target_role_localdata: [
            { value: 'parent', text: '家长' },
            { value: 'teacher', text: '教师' },
            { value: 'all', text: '全部' }
          ],
          status_localdata: [
            { value: 'active', text: '启用' },
            { value: 'inactive', text: '停用' }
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
          if (this.formData.type === 'amount') {
            this.formData.discount = null
          } else if (this.formData.type === 'discount') {
            this.formData.amount = null
          }
          return this.submitForm(res)
        }).catch(() => {
        }).finally(() => {
          uni.hideLoading()
        })
      },
      submitForm(value) {
        const payload = { ...value }
        if (payload.type === 'amount') {
          payload.amount = Number(payload.amount)
          payload.discount = null
        } else if (payload.type === 'discount') {
          payload.discount = Number(payload.discount)
          payload.amount = null
        }
        if (payload.min_spend === '' || payload.min_spend == null) {
          payload.min_spend = null
        } else {
          payload.min_spend = Number(payload.min_spend)
          if (!Number.isFinite(payload.min_spend) || payload.min_spend < 0) payload.min_spend = null
        }
        if (payload.valid_from) {
          const from = new Date(payload.valid_from)
          from.setHours(0, 0, 0, 0)
          payload.valid_from = from.getTime()
        } else {
          payload.valid_from = null
        }
        if (payload.valid_to) {
          const to = new Date(payload.valid_to)
          to.setHours(23, 59, 59, 999)
          payload.valid_to = to.getTime()
        } else {
          payload.valid_to = null
        }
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
          .field("name,description,type,amount,discount,min_spend,is_invite_reward,valid_from,valid_to,target_role,status")
          .get()
          .then(res => {
            const data = res.result.data[0]
            if (data) {
              // 将时间戳转为日期字符串，兼容 uni-datetime-picker
              if (data.valid_from) {
                data.valid_from = new Date(data.valid_from).toISOString().slice(0, 10)
              }
              if (data.valid_to) {
                data.valid_to = new Date(data.valid_to).toISOString().slice(0, 10)
              }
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

