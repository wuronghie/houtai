// 表单校验规则由 schema2code 生成，不建议直接修改校验规则，而建议通过 schema2code 生成, 详情: https://uniapp.dcloud.net.cn/uniCloud/schema


const validator = {
  "appointment_no": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "type": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      },
      {
        "range": [
          {
            "value": "trial",
            "text": "trial"
          },
          {
            "value": "regular",
            "text": "regular"
          }
        ]
      }
    ]
  },
  "parent_id": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "teacher_id": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "status": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
          {
            "value": "contact_request",
            "text": "联系请求"
          },
          {
            "value": "trial_invited",
            "text": "试课邀请"
          },
          {
            "value": "pending_payment",
            "text": "待支付"
          },
          {
            "value": "pending_confirm",
            "text": "待确认"
          },
          {
            "value": "confirmed",
            "text": "已确认"
          },
          {
            "value": "rejected",
            "text": "已拒绝"
          },
          {
            "value": "in_progress",
            "text": "进行中"
          },
          {
            "value": "completed",
            "text": "已完成"
          },
          {
            "value": "cancelled",
            "text": "已取消"
          },
          {
            "value": "refunding",
            "text": "退款中"
          },
          {
            "value": "refunded",
            "text": "已退款"
          }
        ]
      }
    ],
    "defaultValue": "pending_payment"
  },
  "reject_reason": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "cancel_reason": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "notes": {
    "rules": [
      {
        "format": "string"
      }
    ]
  }
}

const enumConverter = {
  "type_valuetotext": {
    "trial": "trial",
    "regular": "regular"
  },
  "status_valuetotext": {
    "contact_request": "联系请求",
    "trial_invited": "试课邀请",
    "pending_payment": "待支付",
    "pending_confirm": "待确认",
    "confirmed": "已确认",
    "rejected": "已拒绝",
    "in_progress": "进行中",
    "completed": "已完成",
    "cancelled": "已取消",
    "refunding": "退款中",
    "refunded": "已退款"
  }
}

function filterToWhere(filter, command) {
  let where = {}
  for (let field in filter) {
    let { type, value } = filter[field]
    switch (type) {
      case "search":
        if (typeof value === 'string' && value.length) {
          where[field] = new RegExp(value)
        }
        break;
      case "select":
        if (value.length) {
          let selectValue = []
          for (let s of value) {
            selectValue.push(command.eq(s))
          }
          where[field] = command.or(selectValue)
        }
        break;
      case "range":
        if (value.length) {
          let gt = value[0]
          let lt = value[1]
          where[field] = command.and([command.gte(gt), command.lte(lt)])
        }
        break;
      case "date":
        if (value.length) {
          let [s, e] = value
          let startDate = new Date(s)
          let endDate = new Date(e)
          where[field] = command.and([command.gte(startDate), command.lte(endDate)])
        }
        break;
      case "timestamp":
        if (value.length) {
          let [startDate, endDate] = value
          where[field] = command.and([command.gte(startDate), command.lte(endDate)])
        }
        break;
    }
  }
  return where
}

export { validator, enumConverter, filterToWhere }
