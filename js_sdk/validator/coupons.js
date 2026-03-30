// 简单校验规则（如需更严格规则，可通过 schema2code 重新生成）

const validator = {
  "name": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ]
  },
  "is_invite_reward": {
    "rules": [
      {
        "format": "bool"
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
      }
    ]
  },
  "amount": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "discount": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  "min_spend": {
    "rules": [
      {
        "format": "number"
      }
    ]
  },
  // 这里使用 string 校验，实际提交时在表单中会转换为时间戳存入数据库
  "valid_from": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "valid_to": {
    "rules": [
      {
        "format": "string"
      }
    ]
  },
  "target_role": {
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
        "required": true
      },
      {
        "format": "string"
      }
    ]
  }
}

const enumConverter = {}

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

