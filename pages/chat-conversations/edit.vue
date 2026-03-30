<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="appointment_id" label="" required>
        <uni-easyinput placeholder="关联的预约ID" v-model="formData.appointment_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="parent_id" label="" required>
        <uni-easyinput placeholder="家长用户ID" v-model="formData.parent_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="teacher_id" label="" required>
        <uni-easyinput placeholder="教师用户ID" v-model="formData.teacher_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="chat_enabled" label="">
        <switch @change="binddata('chat_enabled', $event.detail.value)" :checked="formData.chat_enabled"></switch>
      </uni-forms-item>
      <uni-forms-item name="teacher_deposit_paid" label="">
        <switch @change="binddata('teacher_deposit_paid', $event.detail.value)" :checked="formData.teacher_deposit_paid"></switch>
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
  import { validator } from '../../js_sdk/validator/chat-conversations.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'chat-conversations';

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
        "appointment_id": "",
        "parent_id": "",
        "teacher_id": "",
        "chat_enabled": false,
        "teacher_deposit_paid": false,
        "status": "active"
      }
      return {
        formData,
        formOptions: {
          "status_localdata": [
            {
              "value": "active",
              "text": "active"
            },
            {
              "value": "archived",
              "text": "archived"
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
        db.collection(dbCollectionName).doc(id).field("appointment_id,parent_id,teacher_id,chat_enabled,teacher_deposit_paid,status").get().then((res) => {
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
