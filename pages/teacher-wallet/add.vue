<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="teacher_id" label="" required>
        <uni-easyinput placeholder="教师用户ID" v-model="formData.teacher_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="balance" label="">
        <undefined v-model="formData.balance"></undefined>
      </uni-forms-item>
      <uni-forms-item name="frozen_amount" label="">
        <undefined v-model="formData.frozen_amount"></undefined>
      </uni-forms-item>
      <uni-forms-item name="total_income" label="">
        <undefined v-model="formData.total_income"></undefined>
      </uni-forms-item>
      <uni-forms-item name="total_withdraw" label="">
        <undefined v-model="formData.total_withdraw"></undefined>
      </uni-forms-item>
      <uni-forms-item name="deposit_total" label="">
        <undefined v-model="formData.deposit_total"></undefined>
      </uni-forms-item>
      <uni-forms-item name="deposit_refunded" label="">
        <undefined v-model="formData.deposit_refunded"></undefined>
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
  import { validator } from '../../js_sdk/validator/teacher-wallet.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'teacher-wallet';

  function getValidator(fields) {
    let result = {}
    for (let key in validator) {
      if (fields.includes(key)) {
        result[key] = validator[key]
      }
    }
    return result
  }

  

  export default {
    data() {
      let formData = {
        "teacher_id": "",
        "balance": 0,
        "frozen_amount": 0,
        "total_income": 0,
        "total_withdraw": 0,
        "deposit_total": 0,
        "deposit_refunded": 0
      }
      return {
        formData,
        formOptions: {},
        rules: {
          ...getValidator(Object.keys(formData))
        }
      }
    },
    onReady() {
      this.$refs.form.setRules(this.rules)
    },
    methods: {
      
      /**
       * 验证表单并提交
       */
      submit() {
        uni.showLoading({
          mask: true
        })
        this.$refs.form.validate().then((res) => {
          return this.submitForm(res)
        }).catch(() => {
        }).finally(() => {
          uni.hideLoading()
        })
      },

      /**
       * 提交表单
       */
      submitForm(value) {
        // 使用 clientDB 提交数据
        return db.collection(dbCollectionName).add(value).then((res) => {
          uni.showToast({
            title: '新增成功'
          })
          this.getOpenerEventChannel().emit('refreshData')
          setTimeout(() => uni.navigateBack(), 500)
        }).catch((err) => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        })
      }
    }
  }
</script>
