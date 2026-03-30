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
            "value": "trial",
            "text": "trial"
          },
          {
            "value": "regular",
            "text": "regular"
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
            "value": "unpaid",
            "text": "unpaid"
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
            "value": "unpaid",
            "text": "unpaid"
          },
          {
            "value": "paid",
            "text": "paid"
          },
          {
            "value": "refunding",
            "text": "refunding"
          },
          {
            "value": "refunded",
            "text": "refunded"
          },
          {
            "value": "settled",
            "text": "settled"
          }
        ]
      }
    ],
    "defaultValue": "unpaid"
  }
}

const enumConverter = {
  "order_type_valuetotext": {
    "trial": "trial",
    "regular": "regular",
    "teacher_deposit": "teacher_deposit"
  },
  "deposit_status_valuetotext": {
    "unpaid": "unpaid",
    "paid": "paid",
    "refunded": "refunded",
    "forfeited": "forfeited"
  },
  "status_valuetotext": {
    "unpaid": "unpaid",
    "paid": "paid",
    "refunding": "refunding",
    "refunded": "refunded",
    "settled": "settled"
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
