'use strict';
/**
 * uni-pay 支付成功回调（业务：appointment）
 * 说明：
 * - uni-pay 会根据前端传入的 type，调用 uni-pay-co/notify/<type>.js
 * - 本项目在前端使用 type: 'appointment'
 * - 因此需要本文件来把支付结果同步到业务表 appointments
 *
 * 注意：
 * - 回调要求尽量在 4 秒内完成，避免第三方超时
 * - 这里只做“更新订单状态”的最小逻辑，其他复杂业务建议异步处理
 */

module.exports = async (obj) => {
  let user_order_success = true;
  const startTime = Date.now();

  console.log('[notify:appointment] ========== 回调开始 ==========');
  console.log('[notify:appointment] 接收到的参数 obj:', JSON.stringify(obj, null, 2));

  try {
    const { data = {} } = obj;
    console.log('[notify:appointment] 解析后的 data:', JSON.stringify(data, null, 2));

    const {
      out_trade_no,
      total_fee,
      custom = {},
      order_no,
      status
    } = data;

    console.log('[notify:appointment] 提取的关键字段:', {
      out_trade_no,
      total_fee,
      order_no,
      status,
      custom: JSON.stringify(custom)
    });

    const appointment_id = custom.appointment_id;
    const payment_type = custom.payment_type || 'course_fee';

    console.log('[notify:appointment] 业务参数:', {
      appointment_id,
      payment_type
    });

    if (!appointment_id) {
      console.error('[notify:appointment] ❌ 错误：缺少 custom.appointment_id', {
        out_trade_no,
        total_fee,
        custom: JSON.stringify(custom),
        data: JSON.stringify(data)
      });
      return false;
    }

    const db = uniCloud.database();
    const now = Date.now();

    const appointmentDoc = await db.collection('appointments').doc(appointment_id).get();

    if (!appointmentDoc.data || appointmentDoc.data.length === 0) {
      console.error('[notify:appointment] ❌ 错误：预约不存在', { appointment_id });
      return false;
    }

    const appointment = appointmentDoc.data[0];
    console.log('[notify:appointment] 预约当前状态:', {
      _id: appointment._id,
      status: appointment.status,
      parent_paid: appointment.parent_paid,
      deposit_paid: appointment.deposit_paid
    });

    const baseUpdate = {
      last_pay_out_trade_no: out_trade_no,
      last_pay_total_fee: total_fee,
      last_pay_time: now,
      update_time: now
    };

    let updateData = {};

    if (payment_type === 'deposit') {
      let nextStatus = 'pending_confirm';
      if (appointment.status === 'contact_request') nextStatus = 'contact_request';
      else if (appointment.status === 'trial_invited') nextStatus = 'trial_invited';

      updateData = {
        ...baseUpdate,
        deposit_paid: true,
        deposit_time: now,
        status: nextStatus
      };

      console.log('[notify:appointment] 📝 准备更新预约（保证金）:', JSON.stringify(updateData, null, 2));

      const updateResult = await db.collection('appointments').doc(appointment_id).update(updateData);
      console.log('[notify:appointment] ✅ 更新预约成功（保证金）:', {
        appointment_id,
        updated: updateResult.updated,
        upserted: updateResult.upserted
      });

      try {
        const conversationDoc = await db.collection('chat-conversations').where({ appointment_id }).get();
        if (conversationDoc.data && conversationDoc.data.length > 0) {
          const conversationId = conversationDoc.data[0]._id;
          await db.collection('chat-conversations').doc(conversationId).update({
            chat_enabled: true,
            teacher_deposit_paid: true,
            update_time: now
          });
        }
      } catch (convErr) {
        console.error('[notify:appointment] 更新会话(保证金)失败:', convErr);
      }

      try {
        await db.collection('recruitment-responses').where({ appointment_id }).update({
          deposit_paid: true,
          update_time: now
        });
      } catch (rErr) {
        console.warn('[notify:appointment] 更新招募响应记录:', rErr);
      }
    } else {
      const nextStatus =
        appointment.deposit_paid || appointment.status === 'confirmed' ? 'confirmed' : 'pending_confirm';

      updateData = {
        ...baseUpdate,
        parent_paid: true,
        parent_payment_time: now,
        payment_time: now,
        status: nextStatus
      };

      if (nextStatus === 'confirmed' && !appointment.confirm_time) {
        updateData.confirm_time = now;
      }

      console.log('[notify:appointment] 📝 准备更新预约（课程费）:', JSON.stringify(updateData, null, 2));

      const updateResult = await db.collection('appointments').doc(appointment_id).update(updateData);
      console.log('[notify:appointment] ✅ 更新预约成功（课程费）:', {
        appointment_id,
        updated: updateResult.updated,
        nextStatus
      });
    }

    const verifyDoc = await db.collection('appointments').doc(appointment_id).get();
    const verifyAppointment = verifyDoc.data[0];
    console.log('[notify:appointment] 🔍 验证更新后的预约状态:', {
      appointment_id,
      status: verifyAppointment.status,
      parent_paid: verifyAppointment.parent_paid,
      deposit_paid: verifyAppointment.deposit_paid
    });

    console.log('[notify:appointment] ✅ ========== 回调成功完成 ==========', {
      duration: Date.now() - startTime + 'ms'
    });
  } catch (err) {
    user_order_success = false;
    console.error('[notify:appointment] ❌ 回调执行失败:', err.message, err.stack);
  }

  return user_order_success;
};
