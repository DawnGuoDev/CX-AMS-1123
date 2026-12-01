# 原型-使用者列表支持复制新增：来源与验收记录

## 状态

- 原型技术验收：通过。
- 用户验收：待“原型验收与后续同步”卡真实答复。
- 远端同步、工程登记 PR、PRD 回填与知识库更新：均未提前执行，待用户确认。

## 来源与基线

- 需求：`PRD-使用者列表支持复制新增` version 1 及同名 HTML 评审页。
- 仓库：`DawnGuoDev/CX-AMS-1123`。
- 业务基线：远端 `release @ 28cef45e4967b167b6053c576c1e7624d75ca8ef`（2026-12-01 实际 fetch 后固定）。
- 复用原型：`codex/prototype-preview @ 34bcf30fb9ac7ef0979bdcdf2586b47d38c68231`。
- 原型旧业务来源为 `13c84348c`；对比最新 release 后迁入 AppSidebar 的 AVPA008 增量并核对 MasterPage、FieldForm、RecordDialog、DataGrid、App/theme 和 metadata。与本次页面相关的业务组件本身在两基线间无冲突。
- 技术栈：Vue 3.5.46、Vue Router 4.5.1、Ant Design Vue 4.2.6、Vite 6.4.6；产品知识库未配置同步设计系统，视觉以仓库真实组件、`style.css` 和 App ConfigProvider Token 为准。
- 指定规则条目 `kb-yf0n3cjsow3lqa5ly237` 读取返回 HTTP 500；按上游确认，使用 `metadata.json`、`Masters.validate`、`Auth`、`Json.clean` 为事实来源，待条目恢复后补核。
- 入口迭代依据：原型标注 `474abc0e-db20-486f-bc1d-bb5a18883326` 明确入口应位于每行 Action 列，不应位于批量处理工具条；本版已替代上版工具条单选方案。

逐文件来源与适配见 `../prototype-map.json`，研发回填见 `integration-guide.md`。

## 实现范围

- `SBRM_USER` 顶部工具条不显示“复制新增”；DataGrid 每一行“操作”列均显示行级“复制新增”，点击后直接以该行作为来源，不依赖勾选。
- 复制白名单：部门、班别、职称、是否公司员工、性别。
- 清空：使用者代码/名称/姓/名/中间名、密码、E-Mail、电话/Mobile、IPPhone、警报电话、到职日；不携带 USER_KEY；ACTIVE 固定为 Y。
- 复制态显示“储存并继续新增下一位”；成功后列表即时增加一笔，弹窗保持，共用字段保留、身份/密码/联系方式清空，焦点回到 USER_ID。
- 重复 USER_ID、非法邮箱或缺必填时保留弹窗和当前输入。
- 普通新增沿用 A/M 默认值且无连续动作；修改无连续动作；其他主档仍走既有预览行为。

## 正式验证（当前源码/当前构建）

执行日期：2026-12-01 UTC；独立构建由 Vite `dist/` 通过 `http://127.0.0.1:4173` 提供；Chromium 使用 `/usr/local/bin/chromium`。

| 层级 | 命令/场景 | 结果 |
| --- | --- | --- |
| 单元 | `npm test` | 3/3 通过：白名单/清空、连续重置、必填/唯一/邮箱/枚举代表校验。 |
| 构建 | `npm run build` | 通过，3205 modules；入口、CSS、JS 与 `vendor/opencc.js` 均生成。 |
| 浏览器 | `npm run test:browser` | 8 个关键场景通过；1440×900、1024×768；失败请求 0，控制台错误 0。 |
| 包资源 | 相对路径/隐藏文件/符号链接/HTTP 读取 | 见发布前自检记录；当前入口使用相对 base，适合静态托管。 |

浏览器场景：工具条无复制新增、每一行有行级入口且无需勾选；复制字段带入/清空；非法邮箱保留；连续保存并重置/聚焦；连续两人独立新增；重复代码保留；普通新增默认值与动作回归；停用来源复制后新人启用；1024 响应式。

代表截图（均来自当前构建）：

- `evidence/01-list-copy-entry.png`：每一行“操作”列显示“复制新增”，顶部工具条不显示该入口。
- `evidence/02-copy-prefill.png`：复制新增弹窗与字段清空、说明和连续动作。
- `evidence/03-copy-validation-error.png`：非法邮箱错误、弹窗与输入保留。
- `evidence/04-continue-next.png`：储存成功后弹窗保持、身份字段清空、成功提示。
- `evidence/05-two-users-saved.png`：连续新增两位后列表出现两条独立启用资料。
- `evidence/06-responsive-1024.png`：1024×768 页面可用布局。

## 构建说明与非阻塞提示

- Vite 对同步加载的 `vendor/opencc.js` 给出“非 module script 不打包”的提示；该文件按原型既有策略复制到 `dist/vendor/` 并由入口直接加载，HTTP 验收成功，不是资源缺失。
- 主 JS 约 868 kB，Vite 提示 chunk 超过 500 kB。它来自 Ant Design Vue 与原型工程既有整包加载；不影响本次交互验收，业务实现可沿现有前端拆包策略优化。

## 未验证/后端接续

- 原型未验证真实 `POST /api/master/SBRM_USER`、USER_KEY、PASSWORD_HASH、AddNew 审计、401、部门引用有效性和真实登录。
- 这些保证没有在前端 Mock 中冒充已通过；研发需按 `integration-guide.md` 在业务仓库补 Vitest/Playwright/Java 回归。
