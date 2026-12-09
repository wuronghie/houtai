<template>
  <view class="uni-container">
    <uni-forms ref="form" :model="formData" validateTrigger="bind">
      <uni-forms-item name="name" label="活动名称" required>
        <uni-easyinput placeholder="如：新用户注册礼包" v-model="formData.name"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="type" label="活动类型" required>
        <uni-data-checkbox v-model="formData.type" :localdata="formOptions.type_localdata"></uni-data-checkbox>
        <view class="type-hint">{{ typeHint }}</view>
      </uni-forms-item>
      <uni-forms-item name="coupon_id" label="优惠券模板" required>
        <uni-data-select
          v-model="formData.coupon_id"
          :localdata="formOptions.coupon_localdata"
          placeholder="请选择关联的优惠券模板"
        ></uni-data-select>
      </uni-forms-item>
      <uni-forms-item name="target_role" label="参与角色">
        <uni-data-checkbox v-model="formData.target_role" :localdata="formOptions.target_role_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="status" label="状态">
        <uni-data-checkbox v-model="formData.status" :localdata="formOptions.status_localdata"></uni-data-checkbox>
      </uni-forms-item>
      <uni-forms-item name="start_time" label="开始日期">
        <uni-datetime-picker type="date" v-model="formData.start_time"></uni-datetime-picker>
        <view class="field-hint">可不填，表示立即生效</view>
      </uni-forms-item>
      <uni-forms-item name="end_time" label="结束日期">
        <uni-datetime-picker type="date" v-model="formData.end_time"></uni-datetime-picker>
        <view class="field-hint">可不填，表示长期有效</view>
      </uni-forms-item>
      <uni-forms-item name="total_stock" label="总数量">
        <uni-easyinput type="number" placeholder="-1 表示不限" v-model="formData.total_stock"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="per_user_limit" label="每人限领">
        <uni-easyinput type="number" placeholder="0 表示不限，1 表示每人一次" v-model="formData.per_user_limit"></uni-easyinput>
      </uni-forms-item>
      <uni-forms-item name="remark" label="活动说明">
        <uni-easyinput type="textarea" placeholder="活动规则说明，将展示给运营查看" v-model="formData.remark"></uni-easyinput>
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
  import { validator } from '../../js_sdk/validator/coupon-activities.js';
  import { ACTIVITY_TYPES, ACTIVITY_TYPE_HINTS, normalizeActivityFormPayload } from '../../js_sdk/utils/couponActivityTypes.js';

  const db = uniCloud.database();
  const dbCollectionName = 'coupon-activities';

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
        type: 'register_reward',
        coupon_id: '',
        target_role: 'parent',
        status: 'active',
        start_time: null,
        end_time: null,
        total_stock: -1,
        per_user_limit: 1,
        remark: ''
      }
      return {
        formData,
        formOptions: {
          type_localdata: ACTIVITY_TYPES,
          coupon_localdata: [],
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
    computed: {
      typeHint() {
        const type = Array.isArray(this.formData.type) ? this.formData.type[0] : this.formData.type
        return ACTIVITY_TYPE_HINTS[type] || ''
      }
    },
    onLoad(e) {
      if (e.id) {
        this.formDataId = e.id
        this.getDetail(e.id)
      }
      db.collection('coupons')
        .field('name,_id,status')
        .get()
        .then(res => {
          const list = (res.result && res.result.data) || []
          this.formOptions.coupon_localdata = list.map(item => ({
            value: item._id,
            text: item.name + (item.status === 'inactive' ? '（已停用）' : '')
          }))
        })
        .catch(err => {
          uni.showModal({
            content: err.message || '加载优惠券模板失败',
            showCancel: false
          })
        })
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
        const payload = normalizeActivityFormPayload(value)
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
          .get()
          .then(res => {
            const data = res.result.data[0]
            if (data) {
              if (data.start_time) {
                data.start_time = new Date(data.start_time).toISOString().slice(0, 10)
              }
              if (data.end_time) {
                data.end_time = new Date(data.end_time).toISOString().slice(0, 10)
              }
              this.formData = Object.assign({}, this.formData, data)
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

<style scoped>
.type-hint,
.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #888;
  line-height: 1.5;
}
</style>
