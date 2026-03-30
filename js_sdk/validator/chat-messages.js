// 表单校验规则由 schema2code 生成，不建议直接修改校验规则，而建议通过 schema2code 生成, 详情: https://uniapp.dcloud.net.cn/uniCloud/schema


const validator = {
  "conversation_id": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "sender_id": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "sender_role": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
          {
            "value": "parent",
            "text": "parent"
          },
          {
            "value": "teacher",
            "text": "teacher"
          }
        ]
      }
    ]
  },
  "receiver_id": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "message_type": {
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
            "value": "text",
            "text": "text"
          },
          {
            "value": "image",
            "text": "image"
          },
          {
            "value": "voice",
            "text": "voice"
          },
          {
            "value": "location",
            "text": "location"
          },
          {
            "value": "card",
            "text": "card"
          }
        ]
      }
    ]
  },
  "is_read": {
    "rules": [
      {
        "format": "bool"
      }
    ],
    "defaultValue": false
  },
  "send_status": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
          {
            "value": "sending",
            "text": "sending"
          },
          {
            "value": "sent",
            "text": "sent"
          },
          {
            "value": "failed",
            "text": "failed"
          }
        ]
      }
    ],
    "defaultValue": "sent"
  }
}

const enumConverter = {
  "sender_role_valuetotext": {
    "parent": "parent",
    "teacher": "teacher"
  },
  "message_type_valuetotext": {
    "text": "text",
    "image": "image",
    "voice": "voice",
    "location": "location",
    "card": "card"
  },
  "send_status_valuetotext": {
    "sending": "sending",
    "sent": "sent",
    "failed": "failed"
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
