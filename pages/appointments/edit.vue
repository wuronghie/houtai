<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="appointment_no" label="">
        <uni-easyinput placeholder="预约编号" v-model="formData.appointment_no"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="type" label="" required>
        <uni-data-checkbox v-model="formData.type" :localdata="formOptions.type_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="parent_id" label="" required>
        <uni-easyinput placeholder="家长用户ID" v-model="formData.parent_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="teacher_id" label="" required>
        <uni-easyinput placeholder="教师用户ID" v-model="formData.teacher_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="status" label="">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="reject_reason" label="">
        <uni-easyinput placeholder="教师拒绝原因" v-model="formData.reject_reason"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="cancel_reason" label="">
        <uni-easyinput placeholder="取消原因" v-model="formData.cancel_reason"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="notes" label="">
        <uni-easyinput placeholder="备注信息" v-model="formData.notes"></uni-easyinput>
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
  import { validator } from '../../js_sdk/validator/appointments.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'appointments';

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
        "appointment_no": "",
        "type": "",
        "parent_id": "",
        "teacher_id": "",
        "status": "pending_payment",
        "reject_reason": "",
        "cancel_reason": "",
        "notes": ""
      }
      return {
        formData,
        formOptions: {
          "type_localdata": [
            {
              "value": "trial",
              "text": "trial"
            },
            {
              "value": "regular",
              "text": "regular"
            }
          ],
          "status_localdata": [
            {
              "value": "contact_request",
              "text": "contact_request"
            },
            {
              "value": "pending_payment",
              "text": "pending_payment"
            },
            {
              "value": "pending_confirm",
              "text": "pending_confirm"
            },
            {
              "value": "confirmed",
              "text": "confirmed"
            },
            {
              "value": "rejected",
              "text": "rejected"
            },
            {
              "value": "in_progress",
              "text": "in_progress"
            },
            {
              "value": "completed",
              "text": "completed"
            },
            {
              "value": "cancelled",
              "text": "cancelled"
            },
            {
              "value": "refunding",
              "text": "refunding"
            },
            {
              "value": "refunded",
              "text": "refunded"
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
        db.collection(dbCollectionName).doc(id).field("appointment_no,type,parent_id,teacher_id,status,reject_reason,cancel_reason,notes").get().then((res) => {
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
