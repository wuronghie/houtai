<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="order_no" label="" required>
        <uni-easyinput placeholder="订单号" v-model="formData.order_no"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="appointment_id" label="">
        <uni-easyinput placeholder="关联的预约ID" v-model="formData.appointment_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="parent_id" label="">
        <uni-easyinput placeholder="家长用户ID" v-model="formData.parent_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="teacher_id" label="">
        <uni-easyinput placeholder="教师用户ID" v-model="formData.teacher_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="order_type" label="" required>
        <uni-data-checkbox v-model="formData.order_type" :localdata="formOptions.order_type_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="amount" label="">
        <undefined v-model="formData.amount"></undefined>
      </uni-forms-item>
      <uni-forms-item name="platform_fee_rate" label="">
        <undefined v-model="formData.platform_fee_rate"></undefined>
      </uni-forms-item>
      <uni-forms-item name="platform_fee" label="">
        <undefined v-model="formData.platform_fee"></undefined>
      </uni-forms-item>
      <uni-forms-item name="teacher_income" label="">
        <undefined v-model="formData.teacher_income"></undefined>
      </uni-forms-item>
      <uni-forms-item name="deposit_status" label="">
        <uni-data-checkbox v-model="formData.deposit_status" :localdata="formOptions.deposit_status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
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
  import { validator } from '../../js_sdk/validator/payment-orders.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'payment-orders';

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
        "order_no": "",
        "appointment_id": "",
        "parent_id": "",
        "teacher_id": "",
        "order_type": "",
        "amount": null,
        "platform_fee_rate": null,
        "platform_fee": null,
        "teacher_income": null,
        "deposit_status": "",
        "status": "unpaid"
      }
      return {
        formData,
        formOptions: {
          "order_type_localdata": [
            {
              "value": "trial",
              "text": "trial"
            },
            {
              "value": "regular",
              "text": "regular"
            },
            {
              "value": "teacher_deposit",
              "text": "teacher_deposit"
            }
          ],
          "deposit_status_localdata": [
            {
              "value": "unpaid",
              "text": "unpaid"
            },
            {
              "value": "paid",
              "text": "paid"
            },
            {
              "value": "refunded",
              "text": "refunded"
            },
            {
              "value": "forfeited",
              "text": "forfeited"
            }
          ],
          "status_localdata": [
            {
              "value": "unpaid",
              "text": "unpaid"
            },
            {
              "value": "paid",
              "text": "paid"
            },
            {
              "value": "refunding",
              "text": "refunding"
            },
            {
              "value": "refunded",
              "text": "refunded"
            },
            {
              "value": "settled",
              "text": "settled"
            }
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
        return db.collection(dbCollectionName).doc(this.formDataId).update(value).then((res) => {
          uni.showToast({
            title: '修改成功'
          })
          this.getOpenerEventChannel().emit('refreshData')
          setTimeout(() => uni.navigateBack(), 500)
        }).catch((err) => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        })
      },

      /**
       * 获取表单数据
       * @param {Object} id
       */
      getDetail(id) {
        uni.showLoading({
          mask: true
        })
        db.collection(dbCollectionName).doc(id).field("order_no,appointment_id,parent_id,teacher_id,order_type,amount,platform_fee_rate,platform_fee,teacher_income,deposit_status,status").get().then((res) => {
          const data = res.result.data[0]
          if (data) {
            this.formData = data
            
          }
        }).catch((err) => {
          uni.showModal({
            content: err.message || '请求服务失败',
            showCancel: false
          })
        }).finally(() => {
          uni.hideLoading()
        })
      }
    }
  }
</script>
