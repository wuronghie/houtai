# 优培信息通 · 后台管理端（houtai）

家长 / 教师家教服务平台的 Web 管理后台，基于 **uni-admin 2.5.13（uni-app + Vue 3 + uniCloud）**。
负责教师审核、预约与退款处理、打款失败补打、优惠券运营、聊天与系统消息查看、数据统计。

> **重要：本后台与小程序端 [`test`](../test) 共用同一个 uniCloud 支付宝云空间。**
> 业务逻辑（含数据读写、权限校验、金额计算）全部在小程序仓库的云对象里，后台只做展示与操作入口，
> 不重复实现业务规则。仓库里没有独立的云函数源码，改接口请去 `test/uniCloud-alipay/cloudfunctions`。

- uni-app 应用标识：`__UNI__F0A7ADE`
- 运行形态：H5（`unpackage/dist/build/web` 为构建产物，直接部署）
- 仓库分支：`main`
- 登录方式：账号密码（`uni-id-pages`），需在 `uni-id-users` 中具备后台身份
- **交给客户全新部署：先按小程序 README「十五、迁移到客户账号」做完注册和上传，再做本文件「十一、迁移到客户账号」。**

---

## 一、功能地图

左侧菜单按 `admin.config.js` 的 `staticMenu` 渲染，共 7 组：

### 1. 数据统计

| 页面 | 路径 | 说明 |
|---|---|---|
| 注册概览 | `pages/stats/overview` | 用户、教师、预约、订单等总量与环比 |
| 用户明细 | `pages/stats/users` | 按角色/时间查看注册明细 |
| 趋势分析 | `pages/stats/trend` | 时间序列趋势 |

另有 uni-admin 自带的 `pages/uni-stat/*`（流量、设备、渠道、错误日志等）。

### 2. 用户管理

| 页面 | 路径 |
|---|---|
| 全部用户 | `pages/system/user/list`（支持昵称/手机号/用户 ID 搜索） |
| 教师档案 | `pages/teacher-profiles/list`、`add`、`edit` |
| 教师钱包 | `pages/teacher-wallet/list` |
| 教师流水 | `pages/teacher-transactions/list` |

### 3. 审核中心（挂权限点）

| 页面 | 路径 | 权限点 |
|---|---|---|
| 教师审核 | `pages/audit/teachers` | `AUDIT_TEACHER` |
| 退款审核 | `pages/refunds/list` | `AUDIT_REFUND` |
| 家长招募 | `pages/recruitment/list`、`detail` | `AUDIT_RECRUITMENT` |

### 4. 业务运营

| 页面 | 路径 | 说明 |
|---|---|---|
| 预约管理 | `pages/appointments/list`、`detail`、`add`、`edit`、`order-list` | 详情含试课结算明细、教师打款状态、注销标记 |
| 支付订单 | `pages/payment-orders/list`、`detail` | 支持订单号/昵称/用户 ID 搜索 |
| 教师课表 | `pages/teacher-schedule/list` |
| 评价管理 | `pages/reviews/list`、`add`、`edit` |

`pages/appointments/refund-review` 为退款审核的独立工作页，`processing` 状态也可直接审核。

### 5. 消息中心

| 页面 | 路径 |
|---|---|
| 聊天会话 | `pages/chat-conversations/list`、`messages` |
| 聊天消息 | `pages/chat-messages/list` |
| 系统消息 | `pages/system-messages/list`、`add`、`edit` |

### 6. 营销推广

| 页面 | 路径 | 说明 |
|---|---|---|
| 优惠券模板 | `pages/coupons/list`、`add`、`edit` |
| 优惠活动 | `pages/coupon-activities/list`、`add`、`edit` |
| 自动发券记录 | `pages/user-coupons/list?auto=1` | 注册/登录/邀请自动发放的流水 |
| 用户优惠券 | `pages/user-coupons/list`、`add`、`edit` | |
| **批量发放** | `pages/user-coupons/batch` | 按活动 / 角色 / 指定用户发券，自动跳过已有未使用同模板券 |
| 教师收藏 | `pages/teacher-favorites/list` |

### 7. 系统维护

| 页面 | 路径 |
|---|---|
| 菜单清理 | `pages/system/menu/cleanup` |
| 菜单 / 角色 / 权限 / 标签 / 应用 / 安全 | `pages/system/*` |
| 图标、表格演示 | `pages/demo/*` |

### 独立页面（不在静态菜单内）

| 页面 | 路径 | 说明 |
|---|---|---|
| **打款失败** | `pages/payout-failures/list` | 微信商家转账失败/部分到账的课酬，支持重打与跳转补打；首页有告警入口 |
| 404 | `pages/error/404` | |

---

## 二、技术栈

| 层 | 选型 |
|---|---|
| 框架 | uni-admin 2.5.13（uni-app + Vue 3） |
| 云开发 | uniCloud 支付宝云，`uniCloud.importObject` / `uniCloud.database()` |
| 鉴权 | uni-id（`uni-id-pages` 登录页 + `uni-id-roles` / `uni-id-permissions`） |
| 表格/表单 | `unicloud-db`、`uni-forms`、`uni-data-select`、`uni-data-checkbox`、`uni-table` |
| 图表 | `qiun-data-charts` |
| 构建 | HBuilderX 发行 H5，产物在 `unpackage/dist/build/web` |

---

## 三、目录结构

```
houtai/
├── admin.config.js         # 登录页、首页、顶栏语言/主题、左侧静态菜单
├── pages.json              # 路由注册（新页面必须在这里加）
├── manifest.json
├── vue.config.js           # 打包配置（忽略 uni_modules 内的 md/package.json）
├── pages/
│   ├── index/index.vue     # 首页：数据卡片 + 打款失败告警 + 快捷入口
│   ├── stats/              # 注册概览、用户明细、趋势
│   ├── appointments/       # 预约列表/详情/退款审核
│   ├── audit/              # 教师审核
│   ├── refunds/            # 退款审核列表
│   ├── payment-orders/     # 支付订单
│   ├── payout-failures/    # 打款失败处理
│   ├── coupons/            # 券模板
│   ├── coupon-activities/  # 优惠活动
│   ├── user-coupons/       # 用户券 + 批量发放
│   ├── teacher-*/          # 教师档案、课表、钱包、流水、收藏
│   ├── chat-*/             # 聊天会话与消息
│   ├── system/             # 用户、角色、权限、菜单、标签、应用、安全
│   └── uni-stat/           # uni 统计
├── js_sdk/
│   ├── uni-admin/permission.js   # 菜单与按钮权限过滤
│   ├── utils/adminAccess.js      # admin / auditor 判定
│   ├── utils/requireAuditAccess.js # 审核页进入守卫、删除守卫
│   ├── utils/userSearch.js       # 昵称/手机号/用户ID → uid 反查
│   ├── utils/cloudFile.js        # 云存储地址解析
│   ├── utils/couponActivityTypes.js # 活动类型与表单归一化
│   └── validator/                # 表单校验（payment-orders、teacher-profiles）
├── components/             # 基于 uni-admin 的通用组件
├── store/                  # Vuex（用户信息等）
├── static/                 # 图标、logo
├── windows/leftWindow.vue  # 宽屏左侧窗口
├── unpackage/dist/build/web # H5 构建产物（部署用）
├── README.md               # 本文档
├── changelog.md            # uni-admin 上游版本记录
├── 重置密码说明.md
└── 修改记录.md
```

---

## 四、快速开始

### 1. 环境

- HBuilderX 4.x 及以上
- Node.js 18+（首次运行需 `npm install`，仅用于本地依赖）

### 2. 导入并关联云空间

1. HBuilderX 导入 `houtai/`
2. **关联与 `test` 完全相同的云服务空间**（支付宝云），否则读不到业务数据
3. 运行 → 运行到浏览器（H5）

> 项目已通过 `uni-id-pages` 登录页做鉴权。没有后台身份的账号登录后会停留在无菜单状态，
> 需先在 `uni-id-users` 里给账号配置角色/权限。

### 3. 角色与权限配置

后台分级：

| 角色 | 能力 |
|---|---|
| `admin`（超级管理员） | 全部菜单与操作，含删除 |
| `auditor`（普通管理员） | 可看全部菜单与数据、可审核，**不可删除** |

权限点（`uni-id-permissions`）：

- `AUDIT_TEACHER`：教师审核
- `AUDIT_REFUND`：退款审核
- `AUDIT_RECRUITMENT`：家长招募审核

配置位置：系统维护 → 权限管理 / 角色管理；角色与权限的关联写入 `uni-id-roles`。
判定逻辑见 `js_sdk/utils/adminAccess.js`，页面内用 `requireAuditAccess(vm, permission)` 进入守卫、
`requireDeleteAccess(vm)` 做删除前校验。

> 忘记管理员密码见 [`重置密码说明.md`](./重置密码说明.md)。

### 4. 构建与部署

```
HBuilderX → 发行 → 网站-PC Web 或手机 H5
产物：unpackage/dist/build/web
```

部署到 Nginx / 静态托管即可。首次部署或改动路由后需清浏览器缓存。
若站点不在域名根目录，需在 `manifest.json` → H5 配置里调整 `router.base`。

---

## 五、关键页面说明

### 打款失败（`pages/payout-failures/list`）

- 数据来源：`teacher-wallet` 中状态为 `failed` 的提现单，以及部分到账（`paid_amount > 0`）的未完成单
- 展示：剩余待打金额（`remainAmount` = 申请金额 - 已到账）、教师姓名、失败原因、失败时间
- 操作：
  - **重新打款** → 调 `teacher-wallet.retryFailedPayout`（会先解析教师真实 `uni-id-users._id`）
  - **退款课酬待补打** → 跳转 `pages/appointments/refund-review`
- 处理完成后首页打款告警条自动消失

> 单笔微信商家转账有上限（默认 200 元），云对象会自动拆成多张子单
> （`sub_bills` / `credited_bills`），此处按「剩余金额」展示，部分到账不会重复打款。

### 批量发放优惠券（`pages/user-coupons/batch`）

三种模式：

1. **按优惠活动**：选择活动后按活动规则发放，可看到已发放人数
2. **按角色**：`parent` / `teacher` 全量分页发放
3. **按指定用户**：通过 `userSearch.js` 按昵称 / 手机号 / 用户 ID 找人

共同规则：

- 自动跳过已有**未使用同模板券**的用户，避免重复
- 发放成功后发送系统消息
- 人数较多时分页处理，操作期间不要关闭页面

对应云对象：`coupon-center.adminPreviewIssue`（预览人数）与 `coupon-center.adminBatchIssue`（执行）。

### 退款审核（`pages/refunds/list`、`pages/appointments/refund-review`）

- 展示订单实付、教师课酬、应退金额、券抵扣情况
- `pending` 与 `processing` 均可由平台直接审核
- 审核通过调用 `payment-refund.review` → `uni-pay-co.refund` 实际退款
- 试课失败的退款金额以云对象 `trial-settlement` 口径为准，后台不做二次计算

### 教师审核（`pages/audit/teachers`）

- 教师提交资料 → 后台审核通过/拒绝
- 通过后教师可被家长搜索到

---

## 六、开发约定

### 新增一个后台页面

1. `pages/{模块}/{action}.vue`（动作名：`list` / `detail` / `add` / `edit`）
2. `pages.json` 注册路由
3. 需要出现在左侧菜单时，在 `admin.config.js` 的 `staticMenu` 里加 `menu_id` / `text` / `icon` / `value`
4. 审核类页面加 `permission` 字段，并在 `onLoad` 调 `requireAuditAccess`
5. 删除按钮统一走 `requireDeleteAccess`

### 搜索用户

不要直接写 `where({ nickname: ... })`。用 `js_sdk/utils/userSearch.js`：

```js
import { resolveUserIdsByKeyword } from '@/js_sdk/utils/userSearch.js'
const uids = await resolveUserIdsByKeyword(input) // → ['uid1', 'uid2']
```

它同时匹配 `_id`、`nickname`、`username`、手机号，以及 `teacher-profiles` 的
`display_name` / `real_name` / `contact_mobile`，返回 `uni-id-users._id` 列表。
需要带用户资料时用 `searchUsersByKeyword`，需要拼查询条件时用 `pushUserIdMatchConditions`。

### 业务逻辑归属

| 要做的事 | 去哪里改 |
|---|---|
| 列表查询、字段展示、筛选 | 本仓库 |
| 金额计算、状态流转、权限校验 | `test/uniCloud-alipay/cloudfunctions/*` |
| 数据表结构 | `test/uniCloud-alipay/database/*.schema.json` |

> 后台不新建云对象，也不在 `houtai/uniCloud-alipay` 里放云函数（该目录仅为 HBuilderX 生成的空壳，未纳入版本管理）。

### 代码规范

- 页面 `.vue` 超过 400 行就拆组件
- 禁止把 `uni_modules/` 内插件源码改成本地逻辑（升级会被覆盖）
- Git 提交格式：`feat(appointment): 添加试课邀请` / `fix(payment): 修复退款状态`
- 详细规则见 `test/.cursor/rules/`（两个仓库共用一套约定）

---

## 七、部署清单

1. 确认 `test` 侧新增/修改的云对象已上传（后台依赖：`teacher-wallet`、`coupon-center`、`appointment-query`、`payment-refund`、`recruitment-center`）
2. 后台登录一次以刷新菜单与权限
3. 构建 H5，替换服务器上的 `unpackage/dist/build/web`
4. 清 CDN / 浏览器缓存
5. 验证：首页告警、菜单可见性（超管 vs 普通管理员）、批量发券、打款重试

---

## 八、常见问题

**Q：登录后左侧没有菜单？**
当前账号不是 `admin` / `auditor`，或 `uni-id-roles` / `uni-id-permissions` 未配置。检查 `js_sdk/uni-admin/permission.js` 的过滤结果。

**Q：列表页全空，但数据库有数据？**
后台未关联到与小程序相同的云空间。右键项目 → 重新关联云服务空间。

**Q：点删除提示「普通管理员不能删除数据」？**
`auditor` 角色按设计不可删除，需超管账号操作。

**Q：打款重试仍失败？**
按序排查：微信商户号是否已开通商家转账 → 转账 IP 白名单 → 商户余额 → 教师个人是否已开通收款 → 云对象日志里的微信返回码。

**Q：批量发券人数很少？**
同模板「已有未使用券」的用户会被跳过，属预期。需要强制补发时先让用户用完券，或换一个券模板。

**Q：页面样式错乱？**
确认浏览器未缓存旧产物，必要时硬刷新；宽屏布局由 `windows/leftWindow.vue` 控制。

---

## 九、相关文档

- [`修改记录.md`](./修改记录.md)：按模块记录的后台改动
- [`重置密码说明.md`](./重置密码说明.md)：四种管理员密码重置方式
- [`changelog.md`](./changelog.md)：uni-admin 上游版本记录
- 小程序端：[`test`](../test)，含 [`README.md`](../test/README.md)、`支付和退款流程说明.md`、`流程检查报告.md`

---

## 十、致谢

本项目基于 DCloud 开源的 [uni-admin](https://github.com/dcloudio/uni-admin)（MIT）构建，
沿用其登录、权限、菜单、统计与宽屏布局能力，业务页面为本项目自行开发。

---

## 十一、迁移到客户账号（后台这一侧）

小程序、云空间、微信支付、服务号的逐步点击，写在小程序项目 `test/README.md` 的 **「十五、迁移到客户账号」**。那里从注册 DCloud、微信小程序、服务号、开放平台、商户号开始，一直做到上传云函数。本节不再把那 17 步换种说法重写一遍，避免两份以后改得不一致。做后台之前，那一节的 15.1 到 15.17 必须已经做完，并且对照表已经抄好。

下面只写：**后台要改什么、域名和安全配置填哪里、怎样发出第一个管理员**。

### 11.1 不要做的事

- 不要给 `houtai` 单独再建一个云空间。它必须关联小程序那个新空间，否则登录后列表是空的。
- 不要在 `houtai` 里改支付密钥。密钥只在小程序项目的 `uni-config-center` 里。
- 旧业务数据要不要导入，看小程序 README 的 **15.21**。小程序 AppID 没变时可以整表导入，后台就能看到原来的用户和订单。小程序是新注册的则不要把旧 `uni-id-users` 当成还能登录的账号。无论哪一种，后台管理员密码以新空间为准；`passwordSecret` 若已改成新的，旧管理员密码会失效，按 15.18 重新确认 `role` 为 `admin`。

### 11.2 关联云空间

1. 用客户的 DCloud 账号登录 HBuilderX（与小程序同一账号）。
2. **文件 → 导入 → 从本地目录导入**，选择 `houtai` 文件夹。
3. 若左侧有 `uniCloud-alipay`：右键 → 关联云服务空间 → 支付宝云 → 选小程序已经在用的那个新空间。空间 ID 必须和对照表一致，不能是旧的 `env-00jy6xwsp3a5`。
4. 这个目录里没有业务云函数。上传云函数一律在 `test` 项目里做，按小程序 README 15.10。

### 11.3 发行网页

1. HBuilderX 打开 `houtai`。菜单 **发行 → 网站-PC Web 或手机 H5**。
2. 完成后，要上传的文件都在 `houtai/unpackage/dist/build/web`。把该文件夹里的**内容**（不是外面的 `web` 空壳再套一层）部署到网站。
3. 默认访问路径带 `/admin/`，写在 `manifest.json`：

```json
"h5": {
  "router": {
    "mode": "hash",
    "base": "/admin/"
  }
}
```

三种放法，三选一：

| 客户的网站情况 | 怎么放 | 打开地址 |
|---|---|---|
| 有域名，可以建子目录 | 把 `web` 里的文件放到网站的 `/admin/` 目录 | `https://客户域名/admin/` |
| 有域名，只能放根目录 | 把 `manifest.json` 的 `"base"` 改成 `"/"`，**重新发行**，再把文件放到网站根目录 | `https://客户域名/` |
| 没有服务器 | uniCloud 控制台 → 该空间 → **前端网页托管** → 上传 `web` 内全部文件 | 控制台给出的托管网址。若托管不支持子路径，同样先把 `base` 改成 `"/"` 再发行 |

`mode` 保持 `hash`，不要改成 history，否则刷新页面会 404。

### 11.4 后台域名要加进云空间（否则浏览器一片请求失败）

1. 打开 [https://unicloud.dcloud.net.cn/](https://unicloud.dcloud.net.cn/) ，进入新空间。
2. 找到 **跨域配置** 或 **安全域名**（不同时期控制台名字略有差别，在「网页托管」或「安全」附近）。
3. 添加后台网址的「协议 + 域名」，不要带路径。例如后台打开地址是 `https://admin.example.com/admin/`，这里填 `https://admin.example.com`。
4. 用网页托管时，把托管分配的域名也加进去。
5. 保存后等一两分钟，再强制刷新浏览器（Ctrl+F5）。

这一步不是微信小程序的服务器域名。小程序域名在小程序后台，见小程序 README 15.12。两处都要配，缺一处只有一端能用。

### 11.5 创建第一个超级管理员

1. 浏览器打开后台地址。
2. 若页面上有「注册管理员」或能打开注册管理员页，用客户邮箱注册。密码至少 6 位，建议字母加数字。把账号密码写入对照表，交给客户本人保管。
3. 注册后用该账号登录。左侧应出现：数据统计、用户管理、审核中心、业务运营、消息中心、营销推广、系统维护。
4. 若能打开登录页但提示账号不存在：确认你连的是新空间，不是旧空间。
5. 若登录成功但左侧没有菜单：
   1. uniCloud 控制台 → 云数据库 → `uni-id-users`。
   2. 找到刚注册的用户。
   3. 把 `role` 改成数组，里面只有一个字符串：`admin`。
   4. 退出后台，重新登录。
6. 数据库里还没有角色数据时：回到 HBuilderX 的 `test` 项目，右键 `uniCloud-alipay/database/uni-id-roles.init_data.json` 和 `uni-id-permissions.init_data.json`，执行初始化（见小程序 README 15.9），然后再登录。

忘记密码时用本仓库的 [`重置密码说明.md`](./重置密码说明.md)。那份说明里的云函数名以你空间里真实存在的为准；新空间如果没上传过 `admin-reset-password`，优先用「系统管理 → 用户管理」里另一个已登录的超管重置，或按该文档的数据库方式。

### 11.6 普通管理员（auditor）

客户的运营人员不要都用超级管理员。

1. 用超级管理员登录。
2. **系统维护 → 权限管理**，确认存在三条：`AUDIT_TEACHER`、`AUDIT_REFUND`、`AUDIT_RECRUITMENT`。没有就新增，权限 ID 必须这三个英文，不能改成中文。
3. **角色管理** 新增角色，角色 ID 填 `auditor`，勾上上面三条权限。不要给这个角色删除权限。
4. **用户管理** 新建用户，角色选 `auditor`。
5. 用该用户登录：能看审核、退款、招募，点删除时应提示「普通管理员不能删除数据」。

### 11.7 和后台有关、但配在微信/云那边的白名单

后台点「重新打款」时，真正出网的是小程序空间里的云函数 `teacher-wallet`，不是这台网页服务器。所以：

| 在哪里加 | 加什么 | 不加的表现 |
|---|---|---|
| 服务号 → 基本配置 → IP 白名单 | `47.97.38.108` 和 `112.124.10.115` | 关注服务号后用户绑不上，通知发不出 |
| 微信支付商户平台 → 产品中心 → 商家转账 → 调用 IP 白名单 | 同样这两个 IP | 后台重打款提示 IP 不允许 |
| 小程序后台 → 开发设置 → 服务器域名 | 见小程序 README 15.12 | 只有后台能开，手机小程序请求失败 |
| 云空间跨域 / 安全域名 | 后台网站域名 | 只有小程序能用，后台打开即失败 |
| `wx-oa/config.json` 的 `token`、`encodingAESKey` | 与服务号「服务器配置」逐字相同 | 微信保存服务器配置失败 |
| `uni-pay/config.js` 的 `notifyUrl` | `https://新空间ID.dev-hz.cloudbasefunction.cn/uni-pay-co` | 家长付了款，后台订单仍是待支付 |

这些值改在 `test` 项目里，改完必须按小程序 README 15.10 重新上传公共模块和云函数。只重新发行后台网页不会更新密钥。

### 11.8 后台验收

| 操作 | 预期 |
|---|---|
| 超管登录 | 左侧 7 组菜单都在 |
| 审核中心三个菜单 | 教师审核、退款审核、家长招募能打开 |
| 用户管理搜索一个刚注册的小程序用户 | 能按昵称或手机号找到（用户已在新空间登录过） |
| 教师审核里通过一名教师 | 小程序家长端能搜到 |
| 打款失败页 | 没有失败记录时显示「暂无」；有失败时能点重新打款 |
| 优惠券 → 批量发放 | 能选到券模板和用户。选不到说明云函数 `coupon-center` 没传到这个空间 |
| 换 auditor 登录后点删除 | 被拒绝，数据还在 |

通过以上各项后，把对照表里的后台网址、超管账号交给客户，并提醒他们不要把 AppSecret、APIv3 密钥、证书文件发到公开群。
