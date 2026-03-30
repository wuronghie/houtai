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
  try {
    const { data = {} } = obj;
    const {
      out_trade_no,
      total_fee,
      custom = {}
    } = data; // uni-pay-orders 表内的数据均可获取到

    const appointment_id = custom.appointment_id;
    const payment_type = custom.payment_type; // 'course_fee' | 'deposit'

    if (!appointment_id) {
      console.error('[notify:appointment] missing custom.appointment_id', { out_trade_no, total_fee, custom });
      return false;
    }

    const db = uniCloud.database();
    const now = Date.now();

    // 基础：记录支付单号、金额、时间（字段不存在也不会报错）
    const baseUpdate = {
      last_pay_out_trade_no: out_trade_no,
      last_pay_total_fee: total_fee,
      last_pay_time: now
    };

    if (payment_type === 'deposit') {
      // 教师保证金
      await db.collection('appointments').doc(appointment_id).update({
        ...baseUpdate,
        deposit_paid: true,
        deposit_time: now,
        // 若还在待确认，支付保证金后进入已确认
        status: 'confirmed'
      });
    } else {
      // 家长课程费（默认）
      await db.collection('appointments').doc(appointment_id).update({
        ...baseUpdate,
        parent_paid: true,
        parent_payment_time: now,
        payment_time: now,
        // 若还在待支付，支付后进入待教师确认
        status: 'pending_confirm'
      });
    }

    console.log('[notify:appointment] updated appointment', {
      appointment_id,
      payment_type,
      out_trade_no,
      total_fee
    });
  } catch (err) {
    user_order_success = false;
    console.error('[notify:appointment] failed', err);
  }
  return user_order_success;
};


