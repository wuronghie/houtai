// 表单校验规则由 schema2code 生成，不建议直接修改校验规则，而建议通过 schema2code 生成, 详情: https://uniapp.dcloud.net.cn/uniCloud/schema


const validator = {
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
  "display_name": {
    "rules": [
      {
        "required": true
      },
      {
        "format": "string"
      }
    ],
    "title": "显示名称",
    "label": "显示名称"
  },
  "avatar": {
    "rules": [
      {
        "format": "string"
      }
    ],
    "title": "头像",
    "label": "头像"
  },
  "subjects": {
    "rules": [
      {
        "format": "array"
      }
    ],
    "title": "教学科目",
    "label": "教学科目"
  },
  "grades": {
    "rules": [
      {
        "format": "array"
      }
    ],
    "title": "适合年级",
    "label": "适合年级"
  },
  "hourly_rate": {
    "rules": [
      {
        "format": "number"
      },
      {
        "minimum": 0
      }
    ],
    "title": "课时费",
    "label": "课时费"
  },
  "rating": {
    "rules": [
      {
        "format": "number"
      },
      {
        "minimum": 0,
        "maximum": 5
      }
    ],
    "title": "评分",
    "defaultValue": 5,
    "label": "评分"
  },
  "review_count": {
    "rules": [
      {
        "format": "int"
      },
      {
        "minimum": 0
      }
    ],
    "title": "评价数量",
    "defaultValue": 0,
    "label": "评价数量"
  },
  "introduction": {
    "rules": [
      {
        "format": "string"
      }
    ],
    "title": "个人介绍",
    "label": "个人介绍"
  },
  "teaching_areas": {
    "rules": [
      {
        "format": "array"
      }
    ],
    "title": "教学区域",
    "label": "教学区域"
  },
  "school": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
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
        ]
      }
    ],
    "title": "是否在读",
    "label": "是否在读"
  },
  "experience": {
    "rules": [
      {
        "format": "string"
      },
      {
        "range": [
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
      }
    ],
    "title": "教师资历",
    "label": "教师资历"
  },
  "tags": {
    "rules": [
      {
        "format": "array"
      }
    ],
    "title": "附加标签",
    "label": "附加标签"
  },
  "is_verified": {
    "rules": [
      {
        "format": "bool"
      }
    ],
    "title": "是否已认证",
    "defaultValue": false,
    "label": "是否已认证"
  },
  "available": {
    "rules": [
      {
        "format": "bool"
      }
    ],
    "title": "是否接受预约",
    "defaultValue": true,
    "label": "是否接受预约"
  },
  "total_courses": {
    "rules": [
      {
        "format": "int"
      }
    ],
    "title": "总课程数",
    "defaultValue": 0,
    "label": "总课程数"
  },
  "total_students": {
    "rules": [
      {
        "format": "int"
      }
    ],
    "title": "总学生数",
    "defaultValue": 0,
    "label": "总学生数"
  }
}

const enumConverter = {
  "school_valuetotext": {
    "四川大学": "四川大学",
    "电子科技大学": "电子科技大学",
    "西南交通大学": "西南交通大学",
    "四川农业大学": "四川农业大学",
    "西南财经大学": "西南财经大学",
    "其他985/211": "其他985/211",
    "专职老师": "专职老师（已毕业）",
    "专职老师（已毕业）": "专职老师（已毕业）"
  },
  "experience_valuetotext": {
    "大一（高考刚结束）": "大一（高考刚结束）",
    "大二至大四（1年以内）": "大二至大四（1年以内）",
    "大二至大四（1-2年）": "大二至大四（1-2年）",
    "大二至大四（2年以上）": "大二至大四（2年以上）",
    "研究生在读": "研究生在读",
    "博士在读": "博士在读",
    "专职老师（1-3年）": "专职老师（1-3年）",
    "专职老师（3-5年）": "专职老师（3-5年）",
    "专职老师（5年以上）": "专职老师（5年以上）"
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
