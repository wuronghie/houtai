<template>
  <view>
    <view class="uni-header">
      <view class="uni-group">
        <view class="uni-title"></view>
        <view class="uni-sub-title"></view>
      </view>
      <view class="uni-group">
        <input class="uni-search" type="text" v-model="query" @confirm="search" placeholder="搜索昵称/用户名/教师ID/显示名称" />
        <button class="uni-button" type="default" size="mini" @click="search">搜索</button>
        <button class="uni-button" type="default" size="mini" @click="navigateTo('./add')">新增</button>
        <button class="uni-button" type="default" size="mini" :disabled="!selectedIndexs.length" @click="delTable" v-if="$canDeleteData()">批量删除</button>
        <download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData" :type="exportExcel.type" :name="exportExcel.filename">
          <button class="uni-button" type="primary" size="mini">导出 Excel</button>
        </download-excel>
      </view>
    </view>
    <view class="uni-container">
      <unicloud-db ref="udb" :collection="collectionList" field="teacher_id,display_name,avatar,subjects,grades,hourly_rate,rating,review_count,introduction,teaching_areas,school,experience,tags,is_verified,available,total_courses,total_students,teaching_experience,education,qualifications" :where="where" page-data="replace"
        :orderby="orderby" :getcount="true" :page-size="options.pageSize" :page-current="options.pageCurrent"
        v-slot:default="{data,pagination,loading,error,options}" :options="options" loadtime="manual" @load="onqueryload">
        <uni-table ref="table" :loading="loading" :emptyText="error.message || '没有更多数据'" border stripe type="selection" @selection-change="selectionChange" style="table-layout:fixed;width:100%;">
          <uni-tr>
            <uni-th align="center" style="width:80px;" sortable @sort-change="sortChange($event, 'display_name')">显示名称</uni-th>
            <uni-th align="center" style="width:60px;">头像</uni-th>
            <uni-th align="center" style="width:100px;">科目/年级</uni-th>
            <uni-th align="center" style="width:80px;" sortable @sort-change="sortChange($event, 'hourly_rate')">课时费</uni-th>
            <uni-th align="center" style="width:60px;" sortable @sort-change="sortChange($event, 'rating')">评分</uni-th>
            <uni-th align="center" style="width:80px;" filter-type="select" :filter-data="options.filterData.school_localdata" @filter-change="filterChange($event, 'school')">是否在读</uni-th>
            <uni-th align="center" style="width:80px;" filter-type="select" :filter-data="options.filterData.experience_localdata" @filter-change="filterChange($event, 'experience')">资历</uni-th>
            <uni-th align="center" style="width:60px;" sortable @sort-change="sortChange($event, 'is_verified')">认证</uni-th>
            <uni-th align="center" style="width:60px;" sortable @sort-change="sortChange($event, 'available')">预约</uni-th>
            <uni-th align="center" style="width:180px;">操作</uni-th>
          </uni-tr>
          <uni-tr v-for="(item,index) in data" :key="index">
            <uni-td align="center" style="word-break:break-all;font-size:12px;">{{item.display_name || '-'}}</uni-td>
            <uni-td align="center">
              <image v-if="item.avatar" :src="displayImageUrl(item.avatar)" :style="'width:40px;height:40px;object-fit:cover;border-radius:4px;'"></image>
              <text v-else style="font-size:12px;">-</text>
            </uni-td>
            <uni-td align="center" style="font-size:12px;line-height:1.4;">
              <view style="margin-bottom:4px;">{{ (item.subjects || []).slice(0,2).join('，') }}{{ (item.subjects || []).length > 2 ? '...' : '' }}</view>
              <view style="color:#999;">{{ (item.grades || []).slice(0,2).join('，') }}{{ (item.grades || []).length > 2 ? '...' : '' }}</view>
            </uni-td>
            <uni-td align="center" style="font-size:12px;">{{item.hourly_rate || '-'}}</uni-td>
            <uni-td align="center" style="font-size:12px;">{{item.rating || '-'}}</uni-td>
            <uni-td align="center" style="font-size:12px;word-break:break-all;">{{options.school_valuetotext[item.school] || '-'}}</uni-td>
            <uni-td align="center" style="font-size:12px;word-break:break-all;">{{options.experience_valuetotext[item.experience] || '-'}}</uni-td>
            <uni-td align="center" style="font-size:16px;">{{item.is_verified == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center" style="font-size:16px;">{{item.available == true ? '✅' : '❌'}}</uni-td>
            <uni-td align="center">
              <view class="uni-group" style="display:flex;flex-wrap:wrap;gap:4px;">
                <button @click="openProfileDetail(item)" class="uni-button" size="mini" style="font-size:11px;padding:2px 6px;">查看</button>
                <button @click="auditTeacher(item._id, item.teacher_id, true)" class="uni-button" size="mini" type="primary" style="font-size:11px;padding:2px 6px;">通过</button>
                <button @click="auditTeacher(item._id, item.teacher_id, false)" class="uni-button" size="mini" style="font-size:11px;padding:2px 6px;">拒绝</button>
                <button @click="navigateTo('./edit?id='+item._id, false)" class="uni-button" size="mini" type="default" style="font-size:11px;padding:2px 6px;">编辑</button>
                <button @click="confirmDelete(item._id)" class="uni-button" size="mini" type="warn" style="font-size:11px;padding:2px 6px;" v-if="$canDeleteData()">删除</button>
              </view>
            </uni-td>
          </uni-tr>
        </uni-table>
        <view class="uni-pagination-box">
          <uni-pagination show-icon :page-size="pagination.size" v-model="pagination.current" :total="pagination.count" @change="onPageChanged" />
        </view>
      </unicloud-db>
      <uni-popup ref="profilePopup" type="bottom">
        <view style="background:#fff;border-radius:16px 16px 0 0;max-width:100%;overflow:hidden;max-height:85vh;">
          <!-- 标题栏 -->
          <view style="display:flex;justify-content:space-between;align-items:center;padding:10px 15px;border-bottom:1px solid #e9ecef;background:#f8f9fa;position:sticky;top:0;z-index:10;">
            <view style="font-weight:bold;font-size:15px;color:#333;">教师详细信息</view>
            <view @click="closeProfileDetail" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;color:#999;font-size:22px;line-height:1;cursor:pointer;">×</view>
          </view>
          
          <scroll-view scroll-y="true" style="height: calc(85vh - 50px); background:#f5f5f5;">
            <view v-if="profileLoading" style="padding:40px;text-align:center;color:#999;">加载中...</view>
            <view v-else-if="profileDetail" style="padding:12px;">
              <!-- 微信信息 -->
              <view style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">微信信息</view>
                <view style="display:flex;align-items:center;">
                  <image v-if="profileDetail.wx_avatarUrl" :src="profileDetail.wx_avatarUrl" mode="aspectFill" style="width:50px;height:50px;border-radius:50%;margin-right:10px;border:2px solid #fff;"></image>
                  <view style="flex:1;font-size:13px;">
                    <view style="margin-bottom:4px;color:#333;">微信昵称：<text style="color:#666;">{{ profileDetail.wx_nickname || '未设置' }}</text></view>
                    <view style="margin-bottom:4px;color:#333;">系统昵称：<text style="color:#666;">{{ profileDetail.user_nickname || '未设置' }}</text></view>
                    <view style="color:#333;">手机号：<text style="color:#666;">{{ profileDetail.user_phone || '未设置' }}</text></view>
                  </view>
                </view>
              </view>
              
              <!-- 教师基本信息 -->
              <view style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);display:flex;align-items:flex-start;">
                <image v-if="profileDetail.avatar" :src="displayImageUrl(profileDetail.avatar)" mode="aspectFill" style="width:70px;height:70px;border-radius:8px;margin-right:12px;border:2px solid #e9ecef;"></image>
                <view style="flex:1;min-width:0;">
                  <view style="font-weight:bold;font-size:16px;color:#333;margin-bottom:6px;word-break:break-all;">{{ profileDetail.display_name }}</view>
                  <view style="color:#999;font-size:12px;margin-bottom:4px;">ID：{{ profileDetail.teacher_id }}</view>
                  <view style="color:#333;font-size:12px;margin-bottom:4px;">
                    审核：<text :style="{color: profileDetail.audit_status === 'approved' ? '#19be6b' : profileDetail.audit_status === 'rejected' ? '#dd524d' : profileDetail.audit_status === 'pending' ? '#ff9500' : '#999',fontWeight:'bold'}">{{ profileDetail.audit_status === 'approved' ? '✅ 已通过' : profileDetail.audit_status === 'rejected' ? '❌ 已拒绝' : profileDetail.audit_status === 'pending' ? '⏳ 待审核' : '未设置' }}</text>
                  </view>
                  <view v-if="profileDetail.audit_comment" style="color:#666;font-size:12px;margin-top:6px;padding:6px;background:#f8f9fa;border-radius:4px;line-height:1.5;">
                    <text style="color:#999;">审核意见：</text>{{ profileDetail.audit_comment }}
                  </view>
                </view>
              </view>
              
              <!-- 详细信息卡片 -->
              <view style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">基本信息</view>
                <view style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;font-size:13px;">
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">科目</text>
                    <text style="color:#333;">{{ (profileDetail.subjects || []).join('，') || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">年级</text>
                    <text style="color:#333;">{{ (profileDetail.grades || []).join('，') || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">时薪</text>
                    <text style="color:#333;">{{ profileDetail.hourly_rate || '未设置' }} 元/时</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">评分</text>
                    <text style="color:#333;">{{ profileDetail.rating || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">是否在读</text>
                    <text style="color:#333;">{{ profileDetail.school || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">资历</text>
                    <text style="color:#333;">{{ profileDetail.experience || '未设置' }}</text>
                  </view>
                </view>
                <view style="margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f0;">
                  <view style="color:#999;font-size:12px;margin-bottom:4px;">标签</view>
                  <view style="display:flex;flex-wrap:wrap;gap:6px;">
                    <text v-for="(tag,idx) in (profileDetail.tags || [])" :key="idx" style="display:inline-block;padding:4px 8px;background:#e3f2fd;color:#1976d2;border-radius:4px;font-size:12px;">{{ tag }}</text>
                    <text v-if="!profileDetail.tags || profileDetail.tags.length === 0" style="color:#999;font-size:12px;">未设置</text>
                  </view>
                </view>
                <view style="margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f0;">
                  <view style="color:#999;font-size:12px;margin-bottom:4px;">教学区域</view>
                  <view style="color:#333;font-size:13px;line-height:1.6;">{{ (profileDetail.teaching_areas || []).join('，') || '未设置' }}</view>
                </view>
                <view v-if="profileDetail.introduction" style="margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f0;">
                  <view style="color:#999;font-size:12px;margin-bottom:4px;">个人介绍</view>
                  <view style="color:#333;font-size:13px;line-height:1.6;word-break:break-all;">{{ profileDetail.introduction }}</view>
                </view>
              </view>
              <!-- 教学经验 -->
              <view v-if="profileDetail.teaching_experience" style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">教学经验</view>
                <view style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;font-size:13px;">
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">年限</text>
                    <text style="color:#333;">{{ profileDetail.teaching_experience.years || '未设置' }} 年</text>
                  </view>
                </view>
                <view v-if="profileDetail.teaching_experience.description" style="margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f0;">
                  <view style="color:#999;font-size:12px;margin-bottom:4px;">描述</view>
                  <view style="color:#333;font-size:13px;line-height:1.6;word-break:break-all;">{{ profileDetail.teaching_experience.description }}</view>
                </view>
              </view>
              
              <!-- 学历信息 -->
              <view v-if="profileDetail.education" style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">学历信息</view>
                <view style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;font-size:13px;">
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">学位</text>
                    <text style="color:#333;">{{ profileDetail.education.degree || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">专业</text>
                    <text style="color:#333;">{{ profileDetail.education.major || '未设置' }}</text>
                  </view>
                  <view style="color:#333;line-height:1.6;">
                    <text style="color:#999;display:block;font-size:12px;">毕业年份</text>
                    <text style="color:#333;">{{ profileDetail.education.graduation_year || '未设置' }}</text>
                  </view>
                </view>
              </view>
              
              <!-- 资质证书 -->
              <view style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">资质证书</view>
                <view v-if="!profileDetail.qualifications || profileDetail.qualifications.length === 0" style="color:#999;padding:20px;text-align:center;font-size:13px;">暂无资质证书</view>
                <view v-for="(q,i) in (profileDetail.qualifications || [])" :key="i" style="background:#f8f9fa;padding:10px;margin-bottom:8px;border-radius:6px;border:1px solid #e9ecef;">
                  <view style="font-weight:bold;margin-bottom:8px;color:#333;font-size:14px;">{{ q.name || '未命名证书' }}</view>
                  <view style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;font-size:12px;color:#666;">
                    <view><text style="color:#999;">类型：</text>{{ q.type || '未设置' }}</view>
                    <view><text style="color:#999;">证书号：</text>{{ q.number || '未设置' }}</view>
                    <view><text style="color:#999;">签发机构：</text>{{ q.issued_by || '未设置' }}</view>
                    <view><text style="color:#999;">签发日期：</text>{{ q.issue_date || '未设置' }}</view>
                    <view style="grid-column:1/3;"><text style="color:#999;">到期日期：</text>{{ q.expiry_date || '未设置' }}</view>
                  </view>
                  <view v-if="q.images && q.images.length > 0" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                    <block v-for="(img,idx) in q.images" :key="idx">
                      <image v-if="isImageUrl(img)" :src="displayImageUrl(img)" mode="aspectFill" style="width:80px;height:80px;border-radius:4px;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,0.1);" @click="previewImages(q.images, idx)"></image>
                      <view v-else>
                        <text style="color:#2979ff;font-size:12px;" @click="openAttachment(img)">附件：{{ fileName(img) }}</text>
                      </view>
                    </block>
                  </view>
                </view>
              </view>
              
              <!-- 认证相关图片 -->
              <view v-if="profileDetail.certification && (profileDetail.certification.teacher_cert || profileDetail.certification.education_cert)" style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">认证资料</view>
                <view v-if="profileDetail.certification.teacher_cert" style="margin-bottom:12px;">
                  <view style="margin-bottom:6px;color:#333;font-size:13px;font-weight:500;">教师资格证</view>
                  <image v-if="isImageUrl(profileDetail.certification.teacher_cert)" :src="displayImageUrl(profileDetail.certification.teacher_cert)" mode="aspectFit" style="width:100%;max-height:200px;border-radius:6px;border:2px solid #e9ecef;box-shadow:0 1px 3px rgba(0,0,0,0.1);" @click="previewImages([profileDetail.certification.teacher_cert], 0)"></image>
                  <view v-else>
                    <text style="color:#2979ff;font-size:12px;" @click="openAttachment(profileDetail.certification.teacher_cert)">查看附件：{{ fileName(profileDetail.certification.teacher_cert) }}</text>
                  </view>
                </view>
                <view v-if="profileDetail.certification.education_cert">
                  <view style="margin-bottom:6px;color:#333;font-size:13px;font-weight:500;">学历证明</view>
                  <image v-if="isImageUrl(profileDetail.certification.education_cert)" :src="displayImageUrl(profileDetail.certification.education_cert)" mode="aspectFit" style="width:100%;max-height:200px;border-radius:6px;border:2px solid #e9ecef;box-shadow:0 1px 3px rgba(0,0,0,0.1);" @click="previewImages([profileDetail.certification.education_cert], 0)"></image>
                  <view v-else>
                    <text style="color:#2979ff;font-size:12px;" @click="openAttachment(profileDetail.certification.education_cert)">查看附件：{{ fileName(profileDetail.certification.education_cert) }}</text>
                  </view>
                </view>
              </view>
              
              <!-- 钱包与流水 -->
              <view style="background:#fff;padding:12px;border-radius:8px;margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                <view style="font-weight:bold;margin-bottom:10px;color:#333;font-size:14px;padding-bottom:8px;border-bottom:1px solid #f0f0f0;">教师钱包</view>
                <view v-if="profileWallet" style="display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;font-size:13px;">
                  <view style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#fff;padding:12px;border-radius:8px;">
                    <view style="font-size:12px;opacity:0.9;">可提现余额</view>
                    <view style="font-size:18px;font-weight:bold;">¥{{ Number(profileWallet.balance || 0).toFixed(2) }}</view>
                  </view>
                  <view style="background:#f0f9ff;color:#0c4a6e;padding:12px;border-radius:8px;border:1px solid #bae6fd;">
                    <view style="font-size:12px;color:#0369a1;">冻结金额</view>
                    <view style="font-size:16px;font-weight:bold;">¥{{ Number(profileWallet.frozen_amount || 0).toFixed(2) }}</view>
                  </view>
                  <view style="color:#333;"><text style="color:#999;">累计收入</text> ¥{{ Number(profileWallet.total_income || 0).toFixed(2) }}</view>
                  <view style="color:#333;"><text style="color:#999;">累计提现</text> ¥{{ Number(profileWallet.total_withdraw || 0).toFixed(2) }}</view>
                </view>
                <view v-else style="color:#999;font-size:13px;padding:8px 0;">暂无钱包数据</view>
                <view style="margin-top:12px;padding-top:12px;border-top:1px solid #f0f0f0;">
                  <view style="font-weight:bold;margin-bottom:8px;color:#333;font-size:13px;">最近流水</view>
                  <view v-if="profileTransactions.length" style="max-height:200px;overflow:auto;">
                    <view v-for="(tx,i) in profileTransactions" :key="tx._id" style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f5f5f5;font-size:12px;">
                      <view>
                        <text style="color:#333;">{{ tx.title || '流水' }}</text>
                        <text style="color:#999;margin-left:6px;">{{ formatTxTime(tx.create_time) }}</text>
                      </view>
                      <text :style="{color: (tx.amount || 0) > 0 ? '#19be6b' : '#dd524d', fontWeight: 'bold'}">{{ (tx.amount || 0) > 0 ? '+' : '' }}¥{{ Number(tx.amount || 0).toFixed(2) }}</text>
                    </view>
                  </view>
                  <view v-else style="color:#999;font-size:12px;padding:12px 0;">暂无流水记录</view>
                </view>
              </view>
              
              <!-- 操作按钮 -->
              <view style="display:flex;gap:8px;margin-top:10px;padding:12px;background:#fff;border-top:1px solid #e9ecef;">
                <button type="primary" class="uni-button" style="flex:1;font-size:13px;padding:8px 0;" @click="auditTeacher(profileDetail._id, profileDetail.teacher_id, true)">审核通过</button>
                <button class="uni-button" style="flex:1;font-size:13px;padding:8px 0;" @click="auditTeacher(profileDetail._id, profileDetail.teacher_id, false)">审核不通过</button>
                <button class="uni-button" style="flex:1;font-size:13px;padding:8px 0;" @click="closeProfileDetail">关闭</button>
              </view>
            </view>
          </scroll-view>
        </view>
      </uni-popup>
    </view>
  </view>
</template>

<script>
  
import { requireDeleteAccess } from '@/js_sdk/utils/requireAuditAccess.js'
import { displayImageUrl } from '../../js_sdk/utils/cloudFile.js'
import { enumConverter, filterToWhere } from '../../js_sdk/validator/teacher-profiles.js';
  import { resolveUserIdsByKeyword, pushUserIdMatchConditions } from '../../js_sdk/utils/userSearch.js';

  const db = uniCloud.database()
  // 表查询配置
  const dbOrderBy = '' // 排序字段
  // 分页配置
  const pageSize = 20
  const pageCurrent = 1

  const orderByMapping = {
    "ascending": "asc",
    "descending": "desc"
  }

  export default {
    data() {
      return {
        collectionList: "teacher-profiles",
        query: '',
        nameSearchUserIds: [],
        where: '',
        orderby: dbOrderBy,
        orderByFieldName: "",
        selectedIndexs: [],
        options: {
          pageSize,
          pageCurrent,
          filterData: {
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
          ...enumConverter
        },
        imageStyles: {
          width: 64,
          height: 64
        },
        profileDetail: null,
        profileLoading: false,
        profileWallet: null,
        profileTransactions: [],
        exportExcel: {
          "filename": "teacher-profiles.xls",
          "type": "xls",
          "fields": {
            "teacher_id": "teacher_id",
            "显示名称": "display_name",
            "头像": "avatar",
            "教学科目": "subjects",
            "适合年级": "grades",
            "课时费": "hourly_rate",
            "评分": "rating",
            "评价数量": "review_count",
            "个人介绍": "introduction",
            "教学区域": "teaching_areas",
            "是否在读": "school",
            "教师资历": "experience",
            "附加标签": "tags",
            "是否已认证": "is_verified",
            "是否接受预约": "available",
            "总课程数": "total_courses",
            "总学生数": "total_students"
          }
        },
        exportExcelData: []
      }
    },
    onLoad() {
      this._filter = {}
    },
    onReady() {
      this.$refs.udb.loadData()
    },
    methods: {
      displayImageUrl,
      onqueryload(data) {
        this.exportExcelData = data
      },
      getWhere() {
        const query = this.query.trim()
        if (!query) return ''
        const queryRe = new RegExp(query, 'i')
        const orParts = [
          { _id: query },
          { teacher_id: query },
          { display_name: queryRe },
          { contact_mobile: queryRe },
          { real_name: queryRe }
        ]
        pushUserIdMatchConditions(orParts, this.nameSearchUserIds, ['teacher_id'])
        return db.command.or(orParts)
      },
      async search() {
        const query = this.query.trim()
        this.nameSearchUserIds = query ? await resolveUserIdsByKeyword(query) : []
        this.where = this.getWhere()
        this.$nextTick(() => {
          this.loadData()
        })
      },
      loadData(clear = true) {
        this.$refs.udb.loadData({
          clear
        })
      },
      onPageChanged(e) {
        this.selectedIndexs.length = 0
        this.$refs.table.clearSelection()
        this.$refs.udb.loadData({
          current: e.current
        })
      },
      navigateTo(url, clear) {
        // clear 表示刷新列表时是否清除页码，true 表示刷新并回到列表第 1 页，默认为 true
        uni.navigateTo({
          url,
          events: {
            refreshData: () => {
              this.loadData(clear)
            }
          }
        })
      },
      // 多选处理
      selectedItems() {
        var dataList = this.$refs.udb.dataList
        return this.selectedIndexs.map(i => dataList[i]._id)
      },
      // 批量删除
      delTable() {
        if (!requireDeleteAccess(this)) return
        this.$refs.udb.remove(this.selectedItems(), {
          success:(res) => {
            this.$refs.table.clearSelection()
          }
        })
      },
      // 多选
      selectionChange(e) {
        this.selectedIndexs = e.detail.index
      },
      confirmDelete(id) {
        if (!requireDeleteAccess(this)) return
        this.$refs.udb.remove(id, {
          success:(res) => {
            this.$refs.table.clearSelection()
          }
        })
      },
      sortChange(e, name) {
        this.orderByFieldName = name;
        if (e.order) {
          this.orderby = name + ' ' + orderByMapping[e.order]
        } else {
          this.orderby = ''
        }
        this.$refs.table.clearSelection()
        this.$nextTick(() => {
          this.$refs.udb.loadData()
        })
      },
      filterChange(e, name) {
        this._filter[name] = {
          type: e.filterType,
          value: e.filter
        }
        let newWhere = filterToWhere(this._filter, db.command)
        if (Object.keys(newWhere).length) {
          this.where = newWhere
        } else {
          this.where = ''
        }
        this.$nextTick(() => {
          this.$refs.udb.loadData()
        })
      },
      openProfileDetail(item) {
          if (!item || !item.teacher_id) {
            uni.showModal({ content: '无法获取教师ID', showCancel: false })
            return
          }
          this.profileLoading = true
          this.profileDetail = null
          this.profileWallet = null
          this.profileTransactions = []
          this.$refs.profilePopup.open()
          
          const teacherId = item.teacher_id
          // 教师资料、微信用户、钱包、流水
          Promise.all([
            db.collection('teacher-profiles').where({ teacher_id: teacherId }).get(),
            db.collection('uni-id-users').doc(teacherId).field({
              _id: true,
              nickname: true,
              avatar: true,
              phone: true,
              wx_nickname: true,
              wx_avatarUrl: true,
              wx_openid: true
            }).get(),
            db.collection('teacher-wallet').where({ teacher_id: teacherId }).limit(1).get(),
            db.collection('teacher-transactions').where({ teacher_id: teacherId }).orderBy('create_time', 'desc').limit(30).get()
          ]).then(([profileRes, userRes, walletRes, txRes]) => {
            const profileList = profileRes.result?.data || profileRes.data || []
            const userData = userRes.result?.data || userRes.data || []
            const walletList = walletRes.result?.data || walletRes.data || []
            const txList = txRes.result?.data || txRes.data || []
            
            let profile = profileList.length > 0 ? profileList[0] : item
            let userInfo = userData.length > 0 ? userData[0] : null
            
            this.profileDetail = {
              ...profile,
              wx_nickname: userInfo?.wx_nickname || userInfo?.nickname || '',
              wx_avatarUrl: userInfo?.wx_avatarUrl || userInfo?.avatar || '',
              user_phone: userInfo?.phone || '',
              user_nickname: userInfo?.nickname || ''
            }
            this.profileWallet = walletList.length > 0 ? walletList[0] : null
            this.profileTransactions = txList || []
          }).catch((err) => {
            console.error('加载教师详情失败', err)
            this.profileDetail = item
          }).finally(() => {
            this.profileLoading = false
          })
        },
      closeProfileDetail() {
        this.$refs.profilePopup.close()
      },
      auditTeacher(profileId, teacher_id, approve) {
          if (!profileId) {
            uni.showModal({ content: '教师资料ID缺失', showCancel: false })
            return
          }
          
          if (!teacher_id) {
            uni.showModal({ content: '教师用户ID缺失', showCancel: false })
            return
          }
          
          // 显示输入审核意见的弹窗
          uni.showModal({
            title: approve ? '审核通过' : '审核不通过',
            placeholderText: '请输入审核意见（可选）',
            editable: true,
            success: async (modalRes) => {
              if (modalRes.confirm) {
                const auditComment = modalRes.content || ''
                await this.submitAudit(profileId, teacher_id, approve, auditComment)
              }
            }
          })
        },
      // 提交审核
      async submitAudit(profileId, teacher_id, approve, auditComment) {
        try {
          uni.showLoading({
            title: '审核中...',
            mask: true
          })
          
          const auditStatus = approve ? 'approved' : 'rejected'
          const updateData = {
            audit_status: auditStatus,
            audit_comment: auditComment || ''
          }
          
          // 根据审核状态自动设置 is_verified 和 available
          if (approve) {
            updateData.is_verified = true
            updateData.available = true
          } else {
            updateData.is_verified = false
            updateData.available = false
          }
          
          // 直接使用 profileId 更新数据库
          await db.collection('teacher-profiles').doc(profileId).update(updateData)
          
          // 发送消息给教师
          await this.sendAuditMessage(teacher_id, auditStatus, auditComment, profileId)
          
          uni.hideLoading()
          uni.showToast({
            title: approve ? '审核通过' : '审核拒绝',
            icon: 'success'
          })
          
          // 刷新列表
          this.loadData(false)
          // 如果弹窗打开，关闭它
          if (this.$refs.profilePopup) {
            this.$refs.profilePopup.close()
          }
          
        } catch (err) {
          uni.hideLoading()
          uni.showModal({
            content: err.message || '审核失败',
            showCancel: false
          })
        }
      },
      // 发送审核消息给教师
      async sendAuditMessage(teacherId, auditStatus, auditComment, profileId) {
        try {
          let title = ''
          let content = ''
          
          if (auditStatus === 'approved') {
            title = '教师信息审核通过'
            content = `恭喜！您的教师信息已通过平台审核。${auditComment ? '审核意见：' + auditComment : ''}`
          } else if (auditStatus === 'rejected') {
            title = '教师信息审核未通过'
            content = `很抱歉，您的教师信息审核未通过。${auditComment ? '审核意见：' + auditComment : '请检查并完善您的信息后重新提交。'}`
          }
          
          if (title && content) {
            const teacherMessage = uniCloud.importObject('teacher-message')
            const result = await teacherMessage.sendMessage({
              teacher_id: teacherId,
              type: 'system',
              title: title,
              content: content,
              related_id: profileId,
              action_path: '/pages-teacher/profile/index'
            })
            
            if (result.code !== 0) {
              console.error('发送审核消息失败:', result.message)
            }
          }
        } catch (err) {
          console.error('发送审核消息异常:', err)
          // 消息发送失败不影响主流程，只记录错误
        }
      },
      previewImages(urls, index) {
        if (!Array.isArray(urls) || urls.length === 0) return
        uni.previewImage({ urls, current: index || 0 })
      },
      isImageUrl(url) {
        const resolved = displayImageUrl(url) || url || ''
        return /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(resolved)
      },
      fileName(url) {
        try {
          const u = (url || '').split('?')[0]
          const parts = u.split('/')
          return parts[parts.length - 1] || '附件'
        } catch (e) {
          return '附件'
        }
      },
      formatTxTime(t) {
        if (!t) return '-'
        const d = new Date(typeof t === 'number' ? t : t.seconds ? t.seconds * 1000 : t)
        const now = new Date()
        const today = now.toDateString()
        const day = d.toDateString()
        if (day === today) {
          return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
        }
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0')
      },
      openAttachment(url) {
        if (typeof window !== 'undefined') {
          window.open(url, '_blank')
          return
        }
        uni.downloadFile({
          url,
          success: (res) => {
            const path = res.tempFilePath || res.apFilePath || res.tempFilePath
            if (path) {
              uni.openDocument({
                filePath: path,
                showMenu: true,
                fail: () => {
                  uni.showModal({ content: '无法打开附件', showCancel: false })
                }
              })
            } else {
              uni.showModal({ content: '下载失败', showCancel: false })
            }
          },
          fail: () => {
            uni.showModal({ content: '下载失败', showCancel: false })
          }
        })
      }
    }
  }
</script>

<style>
</style>
