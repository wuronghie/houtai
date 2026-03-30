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
      <uni-forms-item name="rating" label="" required>
        <undefined v-model="formData.rating"></undefined>
      </uni-forms-item>
      <uni-forms-item name="tags" label="">
        <uni-data-checkbox :multiple="true" v-model="formData.tags"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="content" label="">
        <uni-easyinput placeholder="评价内容" v-model="formData.content"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="is_satisfied" label="">
        <switch @change="binddata('is_satisfied', $event.detail.value)" :checked="formData.is_satisfied"></switch>
      </uni-forms-item>
      <uni-forms-item name="continue_cooperation" label="">
        <switch @change="binddata('continue_cooperation', $event.detail.value)" :checked="formData.continue_cooperation"></switch>
      </uni-forms-item>
      <uni-forms-item name="teacher_reply" label="">
        <uni-easyinput placeholder="教师回复" v-model="formData.teacher_reply"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="teacher_reply_time" label="">
        <uni-datetime-picker return-type="timestamp" v-model="formData.teacher_reply_time"></uni-datetime-picker>
      </uni-forms-item>
      <uni-forms-item name="images" label="">
        <uni-data-checkbox :multiple="true" v-model="formData.images"></uni-data-checkbox>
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
  import { validator } from '../../js_sdk/validator/reviews.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'reviews';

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
        "rating": null,
        "tags": [],
        "content": "",
        "is_satisfied": null,
        "continue_cooperation": null,
        "teacher_reply": "",
        "teacher_reply_time": null,
        "images": []
      }
      return {
        formData,
        formOptions: {},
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
        db.collection(dbCollectionName).doc(id).field("appointment_id,parent_id,teacher_id,rating,tags,content,is_satisfied,continue_cooperation,teacher_reply,teacher_reply_time,images").get().then((res) => {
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
