<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="user_id" label="" required>
        <uni-easyinput placeholder="接收用户ID" v-model="formData.user_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="type" label="" required>
        <uni-data-checkbox v-model="formData.type" :localdata="formOptions.type_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="title" label="" required>
        <uni-easyinput placeholder="消息标题" v-model="formData.title"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="content" label="">
        <uni-easyinput placeholder="消息内容" v-model="formData.content"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="related_id" label="">
        <uni-easyinput placeholder="关联的业务ID（预约ID、订单ID等）" v-model="formData.related_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="is_read" label="">
        <switch @change="binddata('is_read', $event.detail.value)" :checked="formData.is_read"></switch>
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
  import { validator } from '../../js_sdk/validator/system-messages.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'system-messages';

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
        "user_id": "",
        "type": "",
        "title": "",
        "content": "",
        "related_id": "",
        "is_read": false
      }
      return {
        formData,
        formOptions: {
          "type_localdata": [
            {
              "value": "system",
              "text": "system"
            },
            {
              "value": "appointment",
              "text": "appointment"
            },
            {
              "value": "payment",
              "text": "payment"
            },
            {
              "value": "review",
              "text": "review"
            },
            {
              "value": "withdraw",
              "text": "withdraw"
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
        db.collection(dbCollectionName).doc(id).field("user_id,type,title,content,related_id,is_read").get().then((res) => {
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
