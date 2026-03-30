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
            "text": "contact_request"
          },
          {
            "value": "pending_payment",
            "text": "pending_payment"
          },
          {
            "value": "pending_confirm",
            "text": "pending_confirm"
          },
          {
            "value": "confirmed",
            "text": "confirmed"
          },
          {
            "value": "rejected",
            "text": "rejected"
          },
          {
            "value": "in_progress",
            "text": "in_progress"
          },
          {
            "value": "completed",
            "text": "completed"
          },
          {
            "value": "cancelled",
            "text": "cancelled"
          },
          {
            "value": "refunding",
            "text": "refunding"
          },
          {
            "value": "refunded",
            "text": "refunded"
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
    "contact_request": "contact_request",
    "pending_payment": "pending_payment",
    "pending_confirm": "pending_confirm",
    "confirmed": "confirmed",
    "rejected": "rejected",
    "in_progress": "in_progress",
    "completed": "completed",
    "cancelled": "cancelled",
    "refunding": "refunding",
    "refunded": "refunded"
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
