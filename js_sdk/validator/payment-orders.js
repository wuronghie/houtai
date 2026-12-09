// 表单校验规则由 schema2code 生成，不建议直接修改校验规则，而建议通过 schema2code 生成, 详情: https://uniapp.dcloud.net.cn/uniCloud/schema


const validator = {
  "order_no": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "appointment_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "parent_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "teacher_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "order_type": {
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
            "value": "course_fee",
            "text": "课程费"
          },
          {
            "value": "deposit",
            "text": "教师信息费"
          },
          {
            "value": "teacher_deposit",
            "text": "teacher_deposit"
          }
        ]
      }
    ]
  },
  "amount": {
    "rules": [
      {
        "format": "number"
      },
      {
        "minimum": 0
      }
    ]
  },
  "total_amount": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "original_amount": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "discount_amount": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "user_coupon_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "coupon_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "platform_fee_rate": {
    "rules": [
      {
        "format": "number"
      },
      {
        "minimum": 0,
        "maximum": 1
      }
    ]
  },
  "platform_fee": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "teacher_income": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "deposit_status": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
          {
            "value": "pending",
            "text": "pending"
          },
          {
            "value": "paid",
            "text": "paid"
          },
          {
            "value": "refunded",
            "text": "refunded"
          },
          {
            "value": "forfeited",
            "text": "forfeited"
          }
        ]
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
            "value": "pending",
            "text": "待支付"
          },
          {
            "value": "unpaid",
            "text": "待支付"
          },
          {
            "value": "paid",
            "text": "已支付"
          },
          {
            "value": "success",
            "text": "已支付"
          },
          {
            "value": "refunding",
            "text": "退款中"
          },
          {
            "value": "refunded",
            "text": "已退款"
          },
          {
            "value": "settled",
            "text": "已结算"
          },
          {
            "value": "cancelled",
            "text": "已取消"
          },
          {
            "value": "failed",
            "text": "支付失败"
          }
        ]
      }
    ],
    "defaultValue": "unpaid"
  }
}

const enumConverter = {
  "order_type_valuetotext": {
    "course_fee": "课程费",
    "deposit": "教师信息费",
    "teacher_deposit": "教师保证金",
    "trial": "试课",
    "regular": "正式课程"
  },
  "deposit_status_valuetotext": {
    "pending": "待支付",
    "unpaid": "未支付",
    "paid": "已支付",
    "refunded": "已退回",
    "forfeited": "已扣收"
  },
  "status_valuetotext": {
    "pending": "待支付",
    "unpaid": "待支付",
    "paid": "已支付",
    "success": "已支付",
    "refunding": "退款中",
    "refunded": "已退款",
    "settled": "已结算",
    "cancelled": "已取消",
    "failed": "支付失败"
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
