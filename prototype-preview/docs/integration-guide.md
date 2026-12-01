# 使用者列表复制新增：研发集成指引

## 业务来源与目标

- 基准：`DawnGuoDev/CX-AMS-1123 release @ 28cef45e4967b167b6053c576c1e7624d75ca8ef`。
- 页面：`frontend/src/pages/MasterPage.vue`，路由 `#/page/SBRM_USER`。
- 真实组件：`FieldForm.vue`、`RecordDialog.vue`、`DataGrid.vue`、`UiCheckbox.vue`。
- 接口不变：`POST /api/master/SBRM_USER`；每次连续保存都是一次独立 POST。
- 字段依据：`backend/src/main/resources/metadata.json#SBRM_USER`；后端校验依据 `Masters.validate`，密码依据 `Auth`，脱敏依据 `Json.clean`。

## 推荐回填顺序

1. 在 `MasterPage.vue` 的 `DataGrid` 使用既有 `#actions="{ row }"` slot，仅当 `props.code === 'SBRM_USER'` 时为每行渲染“复制新增”，点击直接调用 `start(row, true)`（或等价函数）；不要在顶部批量/选中态工具条渲染该入口，也不要依赖 `selected`。
2. 将原有通用克隆改为 SBRM_USER 条件分支：
   - 保留 `ORGAN_KEY / SHIFT_KEY / TITLE / IS_EMPLOYEE / GENDER`；
   - 清空 `USER_ID / USER_NAME / LAST_NAME / FIRST_NAME / MIDDLE_NAME / PASSWORD / E_MAIL / PHONE / MOBILE / IPPHONE_IM / IPPHONE_EXT / ALARM_SMS_PHONE / ALARM_PHONE / HIRE_DATE`；
   - 删除 `USER_KEY` 和所有服务端审计字段，`ACTIVE='Y'`。
3. 普通 `save()` 继续保存后关闭；增加 `saveAndContinue()` 或 `save({ continueNext:true })`：POST 成功 → `refreshOptions()` → `load()` → `notify('储存成功')` → 保留 5 个共用字段并清空个人字段 → `nextTick()` 聚焦 USER_ID。
4. 连续保存失败时不执行重置/关闭；沿用 `act()` 的 `state.error`，保留输入。
5. 仅复制新增态在 RecordDialog 底部显示“储存并继续新增下一位”；普通新增、修改和其他主档不显示。
6. SBRM_USER 顶部工具条移除/不渲染“复制新增”；其他主档的通用“复制”保持不变。在 `legacy-i18n.js` 增加 `Copy & New`、`Save & Add Next`，繁中继续走 OpenCC。
7. 若为稳定聚焦给 FieldForm 增加 field id/ref，避免改变字段组件的值、校验、选项和编辑只读语义。

原型可直接参考：

- `src/user-copy.js`：字段白名单、清空列表、重置逻辑。
- `src/pages/MasterPage.vue`：模式、按钮与成功/失败状态流。
- `src/mock/data.js`：metadata 到前端字段/optionSet 的映射。
- `tests/user-copy.test.mjs` 与 `tests/browser-acceptance.mjs`：代表断言。

## 实际调用契约

```text
POST /api/master/SBRM_USER
Content-Type: application/json

{
  "USER_ID": "E0099001",
  "USER_NAME": "周明宇",
  "PASSWORD": "<操作人输入的新密码>",
  "ORGAN_KEY": "设备工程部",
  "SHIFT_KEY": "A",
  "TITLE": "设备工程师",
  "IS_EMPLOYEE": "Y",
  "GENDER": "M",
  "E_MAIL": "zhou.mingyu@example.invalid",
  "...": "其余当前表单可编辑字段"
}
```

- 不提交来源 `USER_KEY`、`PASSWORD_HASH` 或来源审计字段。
- 服务端生成独立 USER_KEY、ACTIVE=Y、PASSWORD_HASH 与 AddNew 审计。
- USER_ID 对全表（含隐藏资料）唯一；重复返回 400 `唯一键组合已存在：[USER_ID]`。
- PASSWORD 新增必填；E_MAIL 非空时校验格式；GENDER/SHIFT_KEY/IS_EMPLOYEE 和 optionSet 继续由后端保证。

## Mock 替换点

| 原型 | 业务接入 |
| --- | --- |
| `src/mock/api.js#previewMasterStore.save` | 删除；改回业务 `api('/master/SBRM_USER', edit, 'POST')`。 |
| 内存 USER_KEY `U-PREVIEW-*` | 使用服务端响应/刷新后的真实 USER_KEY。 |
| 前端唯一/邮箱代表校验 | 可保留即时提示，但不得替代 `Masters.validate`；最终以后端错误为准。 |
| 内存 ACTIVE 与列表刷新 | 成功后 `refreshOptions()` + `load()` 获取后端状态。 |
| Mock Toast | 复用业务 `notify('储存成功')`。 |

## 必要测试

- Vitest：SBRM_USER 复制只保留 5 项；个人/凭据/USER_KEY 清空；其他主档复制不变；普通新增/修改不出现连续按钮；成功连续重置；失败保留输入。
- Playwright：顶部工具条无“复制新增”、每行 Action 均有入口且无需勾选；连续创建两位；重复 USER_ID 和非法邮箱；停用来源复制后新记录启用；普通新增/修改回归。
- Java/API：两次 POST 生成不同 USER_KEY 与两条 AddNew 审计；PASSWORD_HASH 与来源无关；隐藏 USER_ID 仍参与判重；非法 optionSet/邮件被拒绝。

## 待补核缺口

指定产品规则条目 `kb-yf0n3cjsow3lqa5ly237` 当前调用 `ListKnowledgeVersions` 返回 HTTP 500。上游已确认本次以仓库 metadata/校验源码为事实来源；条目恢复后需补核字段长度、字符集或命名限制，若有差异再走需求变更，不在本原型中臆造。
