<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="conversation_id" label="" required>
        <uni-easyinput placeholder="会话ID" v-model="formData.conversation_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="sender_id" label="" required>
        <uni-easyinput placeholder="发送者ID" v-model="formData.sender_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="sender_role" label="">
        <uni-data-checkbox v-model="formData.sender_role" :localdata="formOptions.sender_role_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="receiver_id" label="">
        <uni-easyinput placeholder="接收者ID" v-model="formData.receiver_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="message_type" label="" required>
        <uni-data-checkbox v-model="formData.message_type" :localdata="formOptions.message_type_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="is_read" label="">
        <switch @change="binddata('is_read', $event.detail.value)" :checked="formData.is_read"></switch>
      </uni-forms-item>
      <uni-forms-item name="send_status" label="">
        <uni-data-checkbox v-model="formData.send_status" :localdata="formOptions.send_status_localdata"></uni-data-checkbox>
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
  import { validator } from '../../js_sdk/validator/chat-messages.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'chat-messages';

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
        "conversation_id": "",
        "sender_id": "",
        "sender_role": "",
        "receiver_id": "",
        "message_type": "",
        "is_read": false,
        "send_status": "sent"
      }
      return {
        formData,
        formOptions: {
          "sender_role_localdata": [
            {
              "value": "parent",
              "text": "parent"
            },
            {
              "value": "teacher",
              "text": "teacher"
            }
          ],
          "message_type_localdata": [
            {
              "value": "text",
              "text": "text"
            },
            {
              "value": "image",
              "text": "image"
            },
            {
              "value": "voice",
              "text": "voice"
            },
            {
              "value": "location",
              "text": "location"
            },
            {
              "value": "card",
              "text": "card"
            }
          ],
          "send_status_localdata": [
            {
              "value": "sending",
              "text": "sending"
            },
            {
              "value": "sent",
              "text": "sent"
            },
            {
              "value": "failed",
              "text": "failed"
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
        db.collection(dbCollectionName).doc(id).field("conversation_id,sender_id,sender_role,receiver_id,message_type,is_read,send_status").get().then((res) => {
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
