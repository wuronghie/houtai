// 优惠活动配置表 coupon-activities 简单校验规则

const validator = {
  "name": {
    "rules": [
      { "required": true },
      { "format": "string" }
    ]
  },
  "type": {
    "rules": [
      { "required": true },
      { "format": "string" }
    ]
  },
  "coupon_id": {
    "rules": [
      { "required": true },
      { "format": "string" }
    ]
  },
  "target_role": {
    "rules": [
      { "format": "string" }
    ]
  },
  "status": {
    "rules": [
      { "required": true },
      { "format": "string" }
    ]
  },
  "total_stock": {
    "rules": [
      { "format": "int" }
    ]
  },
  "per_user_limit": {
    "rules": [
      { "format": "int" }
    ]
  },
  "start_time": {
    "rules": [
      { "format": "string" }
    ]
  },
  "end_time": {
    "rules": [
      { "format": "string" }
    ]
  },
  "remark": {
    "rules": [
      { "format": "string" }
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

