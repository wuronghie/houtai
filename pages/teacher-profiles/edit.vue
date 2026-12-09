<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="teacher_id" label="" required>
        <uni-easyinput placeholder="教师用户ID" v-model="formData.teacher_id"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="display_name" label="显示名称" required>
        <uni-easyinput placeholder="教师显示名称" v-model="formData.display_name"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="avatar" label="头像">
        <uni-easyinput placeholder="头像URL" v-model="formData.avatar"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="subjects" label="教学科目">
        <uni-data-checkbox :multiple="true" v-model="formData.subjects"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="grades" label="适合年级">
        <uni-data-checkbox :multiple="true" v-model="formData.grades"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="hourly_rate" label="课时费">
        <undefined v-model="formData.hourly_rate"></undefined>
      </uni-forms-item>
      <uni-forms-item name="rating" label="评分">
        <undefined v-model="formData.rating"></undefined>
      </uni-forms-item>
      <uni-forms-item name="review_count" label="评价数量">
        <uni-easyinput placeholder="评价数量" type="number" v-model="formData.review_count"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="introduction" label="个人介绍">
        <uni-easyinput placeholder="教师个人介绍" v-model="formData.introduction"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="teaching_areas" label="教学区域">
        <uni-data-checkbox :multiple="true" v-model="formData.teaching_areas"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="school" label="是否在读">
        <uni-data-checkbox v-model="formData.school" :localdata="formOptions.school_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="experience" label="教师资历">
        <uni-data-checkbox v-model="formData.experience" :localdata="formOptions.experience_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="tags" label="附加标签">
        <uni-data-checkbox :multiple="true" v-model="formData.tags"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="is_verified" label="是否已认证">
        <switch @change="binddata('is_verified', $event.detail.value)" :checked="formData.is_verified"></switch>
      </uni-forms-item>
      <uni-forms-item name="available" label="是否接受预约">
        <switch @change="binddata('available', $event.detail.value)" :checked="formData.available"></switch>
      </uni-forms-item>
      <uni-forms-item name="total_courses" label="总课程数">
        <uni-easyinput placeholder="已完成的总课程数" type="number" v-model="formData.total_courses"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="total_students" label="总学生数">
        <uni-easyinput placeholder="教过的总学生数" type="number" v-model="formData.total_students"></uni-easyinput>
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
  import { validator } from '../../js_sdk/validator/teacher-profiles.js';

  const db = uniCloud.database();
  const dbCmd = db.command;
  const dbCollectionName = 'teacher-profiles';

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
        "display_name": "",
        "avatar": "",
        "subjects": [],
        "grades": [],
        "hourly_rate": null,
        "rating": 5,
        "review_count": 0,
        "introduction": "",
        "teaching_areas": [],
        "school": "",
        "experience": "",
        "tags": [],
        "is_verified": false,
        "available": true,
        "total_courses": 0,
        "total_students": 0
      }
      return {
        formData,
        formOptions: {
          "school_localdata": [
            {
              "value": "四川大学",
              "text": "四川大学"
            },
            {
              "value": "电子科技大学",
              "text": "电子科技大学"
            },
            {
              "value": "西南交通大学",
              "text": "西南交通大学"
            },
            {
              "value": "四川农业大学",
              "text": "四川农业大学"
            },
            {
              "value": "西南财经大学",
              "text": "西南财经大学"
            },
            {
              "value": "其他985/211",
              "text": "其他985/211"
            },
            {
              "value": "专职老师",
              "text": "专职老师（已毕业）"
            },
            {
              "value": "专职老师（已毕业）",
              "text": "专职老师（已毕业）"
            }
          ],
          "experience_localdata": [
            {
              "value": "大一（高考刚结束）",
              "text": "大一（高考刚结束）"
            },
            {
              "value": "大二至大四（1年以内）",
              "text": "大二至大四（1年以内）"
            },
            {
              "value": "大二至大四（1-2年）",
              "text": "大二至大四（1-2年）"
            },
            {
              "value": "大二至大四（2年以上）",
              "text": "大二至大四（2年以上）"
            },
            {
              "value": "研究生在读",
              "text": "研究生在读"
            },
            {
              "value": "博士在读",
              "text": "博士在读"
            },
            {
              "value": "专职老师（1-3年）",
              "text": "专职老师（1-3年）"
            },
            {
              "value": "专职老师（3-5年）",
              "text": "专职老师（3-5年）"
            },
            {
              "value": "专职老师（5年以上）",
              "text": "专职老师（5年以上）"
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
        db.collection(dbCollectionName).doc(id).field("teacher_id,display_name,avatar,subjects,grades,hourly_rate,rating,review_count,introduction,teaching_areas,school,experience,tags,is_verified,available,total_courses,total_students").get().then((res) => {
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
